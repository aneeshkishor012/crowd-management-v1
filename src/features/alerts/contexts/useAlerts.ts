import { useContext } from "react";

import { AlertsContext, type AlertsContextValue } from "./alertsContext";

export function useAlerts(): AlertsContextValue {
    const context = useContext(AlertsContext);

    if (!context) {
        throw new Error(
            "useAlerts must be used within AlertsProvider.",
        );
    }

    return context;
}
