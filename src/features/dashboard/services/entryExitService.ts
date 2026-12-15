
import { apiRequest } from "../../../services/apiClient";

import type {
    EntryExitRecord,
    EntryExitRequest,
    EntryExitResponse,
} from "../types/entryExit";

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function requireString(value: unknown, field: string): string {
    if (typeof value !== "string") {
        throw new Error(`Invalid entry-exit field: ${field}`);
    }

    return value;
}

function requireNumber(value: unknown, field: string): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new Error(`Invalid entry-exit field: ${field}`);
    }

    return value;
}

function nullableNumber(
    value: unknown,
    field: string,
): number | null {
    if (value === null || value === undefined) return null;

    return requireNumber(value, field);
}

function nullableString(
    value: unknown,
    field: string,
): string | null {
    if (value === null || value === undefined) return null;

    return requireString(value, field);
}


function parseEntryExitRecord(
    value: unknown,
    index: number,

): EntryExitRecord {
    if (!isRecord(value)) {
        throw new Error(`Invalid visitor record at index ${index}.`);
    }

    return {
        personId: requireString(value.personId, `records[${index}].personId`),
        personName: requireString(value.personName, `records[${index}].personName`),
        gender: requireString(value.gender, `records[${index}].gender`),
        zoneId: requireString(value.zoneId, `records[${index}].zoneId`),
        zoneName: requireString(value.zoneName, `records[${index}].zoneName`),
        severity: requireString(value.severity, `records[${index}].severity`),
        entryUtc: requireNumber(value.entryUtc, `records[${index}].entryUtc`),
        entryLocal: requireString(value.entryLocal, `records[${index}].entryLocal`),
        exitUtc: nullableNumber(value.exitUtc, `records[${index}].exitUtc`),
        exitLocal: nullableString(value.exitLocal, `records[${index}].exitLocal`),
        dwellMinutes: nullableNumber(
            value.dwellMinutes,
            `records[${index}].dwellMinutes`,
        ),
    };
}

function parseEntryExitResponse(
    value: unknown,
): EntryExitResponse {
    if (!isRecord(value) || !Array.isArray(value.records)) {
        throw new Error("Invalid entry-exit API response.");
    }

    return {
        siteId: requireString(value.siteId, "siteId"),
        totalRecords: requireNumber(value.totalRecords, "totalRecords"),
        totalPages: requireNumber(value.totalPages, "totalPages"),
        pageNumber: requireNumber(value.pageNumber, "pageNumber"),
        pageSize: requireNumber(value.pageSize, "pageSize"),
        records: value.records.map(parseEntryExitRecord),
    };
}

export async function fetchEntryExitRecords(
    token: string,
    request: EntryExitRequest,
    signal?: AbortSignal,
): Promise<EntryExitResponse> {
    const response = await apiRequest<unknown>(
        "/api/analytics/entry-exit",
        {
            method: "POST",
            token,
            body: request,
            signal,
        },
    );

    return parseEntryExitResponse(response);
}
