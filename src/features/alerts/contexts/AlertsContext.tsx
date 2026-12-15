
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import { io } from "socket.io-client";

import { useAuth } from "../../../contexts/AuthContext";

export type AlertSeverity =
    | "high"
    | "medium"
    | "low"
    | "unspecified";

export type AlertConnectionStatus =
    | "not-configured"
    | "connecting"
    | "connected"
    | "disconnected"
    | "error";

export interface AlertItem {
    id: string;
    visitorName: string;
    action: string;
    site: string;
    zone: string;
    severity: AlertSeverity;
    timeLabel: string;
    isRead: boolean;
}

interface AlertsContextValue {
    alerts: AlertItem[];
    unreadCount: number;
    isDrawerOpen: boolean;
    connectionStatus: AlertConnectionStatus;

    toggleDrawer: () => void;
    closeDrawer: () => void;
    markAlertRead: (id: string) => void;
    markAllRead: () => void;
    clearAlerts: () => void;
}

const AlertsContext = createContext<AlertsContextValue | null>(
    null,
);

const MAX_ALERTS = 100;

const SOCKET_URL =
    import.meta.env.VITE_SOCKET_URL?.trim() || "";

// Safely inspect untrusted event payloads.
function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

// Read a string field without assuming the full event schema.
function readText(
    source: Record<string, unknown>,
    keys: string[],
): string | null {
    for (const key of keys) {
        const value = source[key];

        if (
            typeof value === "string" &&
            value.trim()
        ) {
            return value.trim();
        }

        if (
            typeof value === "number" &&
            Number.isFinite(value)
        ) {
            return String(value);
        }

        if (isRecord(value)) {
            const nestedValue =
                value.name ??
                value.label ??
                value.title;

            if (
                typeof nestedValue === "string" &&
                nestedValue.trim()
            ) {
                return nestedValue.trim();
            }
        }
    }

    return null;
}

function normalizeAction(value: string | null): string {
    if (!value) return "Movement event";

    const normalized = value.toLowerCase();

    if (
        normalized.includes("entry") ||
        normalized.includes("enter") ||
        normalized.includes("arrival")
    ) {
        return "Entry";
    }

    if (
        normalized.includes("exit") ||
        normalized.includes("leave") ||
        normalized.includes("depart")
    ) {
        return "Exit";
    }

    return value.charAt(0).toUpperCase() + value.slice(1);
}

function normalizeSeverity(
    value: string | null,
): AlertSeverity {
    switch (value?.trim().toLowerCase()) {
        case "high":
            return "high";

        case "medium":
            return "medium";

        case "low":
            return "low";

        default:
            return "unspecified";
    }
}

function formatEventTime(value: string | null): string {
    if (!value) {
        return new Date().toLocaleString();
    }

    const numericValue = Number(value);

    if (
        value.trim() !== "" &&
        Number.isFinite(numericValue)
    ) {
        const milliseconds =
            Math.abs(numericValue) < 1_000_000_000_000
                ? numericValue * 1000
                : numericValue;

        return new Date(milliseconds).toLocaleString();
    }

    const parsedDate = Date.parse(value);

    if (Number.isFinite(parsedDate)) {
        return new Date(parsedDate).toLocaleString();
    }

    // Preserve backend-local date strings if they cannot be parsed.
    return value;
}

// Convert backend event payload into the UI model.
function normalizeAlert(
    payload: unknown,
    generatedId: string,
): AlertItem {
    const root = isRecord(payload) ? payload : {};

    // Support either a direct payload or a payload.data object.
    const source = isRecord(root.data)
        ? root.data
        : root;

    const actionValue = readText(source, [
        "actionType",
        "action",
        "event",
    ]);

    const visitorName = readText(source, [
        "personName",
        "visitorName",
        "visitor",
        "name",
    ]);

    const site = readText(source, [
        "siteName",
        "site",
        "siteId",
    ]);

    const zone = readText(source, [
        "zoneName",
        "zone",
        "zoneId",
    ]);

    const severityValue = readText(source, [
        "severity",
    ]);

    const eventTime = readText(source, [
        "timestamp",
        "eventTime",
        "occurredAt",
        "createdAt",
        "time",
        "entryLocal",
        "exitLocal",
    ]);

    const eventId = readText(source, [
        "alertId",
        "eventId",
        "id",
    ]);

    return {
        id: eventId || generatedId,
        visitorName:
            visitorName || "Visitor details unavailable",
        action: normalizeAction(actionValue),
        site: site || "Site not provided",
        zone: zone || "Zone not provided",
        severity: normalizeSeverity(severityValue),
        timeLabel: formatEventTime(eventTime),
        isRead: false,
    };
}

export function AlertsProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { isAuthenticated, token } = useAuth();

    const [alerts, setAlerts] = useState<AlertItem[]>([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const [connectionStatus, setConnectionStatus] =
        useState<AlertConnectionStatus>("disconnected");

    const eventSequence = useRef(0);


    useEffect(() => {
        if (!isAuthenticated || !token) {
            setConnectionStatus("disconnected");
            return;
        }

        if (!SOCKET_URL) {
            setConnectionStatus("not-configured");
            return;
        }

        setConnectionStatus("connecting");

        const socket = io(SOCKET_URL, {
            // Send the login JWT through Socket.IO authentication.
            // Do not put the JWT in the URL.
            auth: {
                token,
            },

            transports: ["websocket"],

            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 10000,
        });

        const handleConnect = () => {
            setConnectionStatus("connected");
        };

        const handleDisconnect = () => {
            setConnectionStatus("disconnected");
        };

        const handleConnectError = () => {
            setConnectionStatus("error");
        };

        const handleAlert = (payload: unknown) => {
            eventSequence.current += 1;

            const generatedId =
                `alert-${Date.now()}-${eventSequence.current}`;

            const newAlert = normalizeAlert(
                payload,
                generatedId,
            );

            setAlerts((current) =>
                [newAlert, ...current].slice(0, MAX_ALERTS),
            );
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);

        // Backend event subscription.
        socket.on("alert", handleAlert);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("alert", handleAlert);

            socket.disconnect();
        };
    }, [isAuthenticated, token]);


    const toggleDrawer = useCallback(() => {
        setIsDrawerOpen((current) => !current);
    }, []);

    const closeDrawer = useCallback(() => {
        setIsDrawerOpen(false);
    }, []);

    const markAlertRead = useCallback((id: string) => {
        setAlerts((current) =>
            current.map((alert) =>
                alert.id === id
                    ? { ...alert, isRead: true }
                    : alert,
            ),
        );
    }, []);

    const markAllRead = useCallback(() => {
        setAlerts((current) =>
            current.map((alert) => ({
                ...alert,
                isRead: true,
            })),
        );
    }, []);

    const clearAlerts = useCallback(() => {
        setAlerts([]);
    }, []);

    const unreadCount = useMemo(
        () => alerts.filter((alert) => !alert.isRead).length,
        [alerts],
    );

    const contextValue = useMemo<AlertsContextValue>(
        () => ({
            alerts,
            unreadCount,
            isDrawerOpen,
            connectionStatus,
            toggleDrawer,
            closeDrawer,
            markAlertRead,
            markAllRead,
            clearAlerts,
        }),
        [
            alerts,
            unreadCount,
            isDrawerOpen,
            connectionStatus,
            toggleDrawer,
            closeDrawer,
            markAlertRead,
            markAllRead,
            clearAlerts,
        ],
    );

    return (
        <AlertsContext.Provider value={contextValue}>
            {children}
        </AlertsContext.Provider>
    );
}

export function useAlerts(): AlertsContextValue {
    const context = useContext(AlertsContext);

    if (!context) {
        throw new Error(
            "useAlerts must be used within AlertsProvider.",
        );
    }

    return context;
}
