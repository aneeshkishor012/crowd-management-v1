import type {
    AlertItem,
    AlertSeverity,
} from "./alertsContext";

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
        return formatDateTime(new Date());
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

        return formatDateTime(new Date(milliseconds));
    }

    const parsedDate = Date.parse(value);

    if (Number.isFinite(parsedDate)) {
        return formatDateTime(new Date(parsedDate));
    }

    // Preserve backend-local date strings if they cannot be parsed.
    return value;
}

function formatDateTime(date: Date): string {
    const parts = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);
    const getPart = (type: string) =>
        parts.find((part) => part.type === type)?.value ?? "";

    return `${getPart("month")} ${getPart("day")} ${getPart("year")} ${getPart("hour")}:${getPart("minute")}`;
}

// Convert backend event payload into the UI model.
export function normalizeAlert(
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
        "direction",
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
        "ts",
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
