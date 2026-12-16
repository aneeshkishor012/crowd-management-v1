import {
    useCallback,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import { ALERT_EVENT } from "../../realtime/events";
import {
    useSocketEvent,
    useSocketStatus,
} from "../../realtime/useSocket";

import { normalizeAlert } from "./alertNormalizer";
import {
    AlertsContext,
    type AlertItem,
    type AlertsContextValue,
} from "./alertsContext";

const MAX_ALERTS = 100;

export function AlertsProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [alerts, setAlerts] = useState<AlertItem[]>([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    // The connection itself is shared with live occupancy.
    const connectionStatus = useSocketStatus();

    const eventSequence = useRef(0);

    useSocketEvent(ALERT_EVENT, (payload) => {
        eventSequence.current += 1;

        const generatedId =
            `alert-${Date.now()}-${eventSequence.current}`;

        const newAlert = normalizeAlert(payload, generatedId);

        setAlerts((current) =>
            [newAlert, ...current].slice(0, MAX_ALERTS),
        );
    });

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
