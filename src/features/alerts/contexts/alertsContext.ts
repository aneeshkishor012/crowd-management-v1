import { createContext } from "react";

import type { SocketStatus } from "../../realtime/socketManager";

export type AlertSeverity =
    | "high"
    | "medium"
    | "low"
    | "unspecified";

export type AlertConnectionStatus = SocketStatus;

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

export interface AlertsContextValue {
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

export const AlertsContext =
    createContext<AlertsContextValue | null>(null);
