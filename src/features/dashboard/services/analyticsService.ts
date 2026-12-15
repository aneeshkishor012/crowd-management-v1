
import { apiRequest } from "../../../services/apiClient";

import type {
  AnalyticsBaseResponse,
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyResponse,
} from "../types/analytics";

export interface AnalyticsRequest {
  siteId: string;
  fromUtc: number;
  toUtc: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function requireNumber(
  value: unknown,
  field: string,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid analytics field: ${field}`);
  }

  return value;
}

function requireString(
  value: unknown,
  field: string,
): string {
  if (typeof value !== "string") {
    throw new Error(`Invalid analytics field: ${field}`);
  }

  return value;
}

function parseBaseResponse(
  response: unknown,
): AnalyticsBaseResponse & Record<string, unknown> {
  if (!isRecord(response)) {
    throw new Error("Invalid analytics response.");
  }

  return {
    ...response,
    siteId: requireString(response.siteId, "siteId"),
    fromUtc: requireNumber(response.fromUtc, "fromUtc"),
    toUtc: requireNumber(response.toUtc, "toUtc"),
  };
}

function parseBuckets(
  response: unknown,
): {
  timezone: string;
  buckets: Record<string, unknown>[];
} {
  if (!isRecord(response) || !Array.isArray(response.buckets)) {
    throw new Error("Invalid analytics buckets response.");
  }

  const timezone = requireString(response.timezone, "timezone");

  const buckets = response.buckets.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid analytics bucket at index ${index}.`);
    }

    return item;
  });

  return { timezone, buckets };
}

async function postAnalytics(
  endpoint: string,
  token: string,
  request: AnalyticsRequest,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiRequest<unknown>(endpoint, {
    method: "POST",
    token,
    body: request,
    signal,
  });
}

export async function fetchFootfall(
  token: string,
  request: AnalyticsRequest,
  signal?: AbortSignal,
): Promise<FootfallResponse> {
  const raw = await postAnalytics(
    "/api/analytics/footfall",
    token,
    request,
    signal,
  );

  const response = parseBaseResponse(raw);

  return {
    siteId: response.siteId,
    fromUtc: response.fromUtc,
    toUtc: response.toUtc,
    footfall: requireNumber(response.footfall, "footfall"),
  };
}

export async function fetchDwell(
  token: string,
  request: AnalyticsRequest,
  signal?: AbortSignal,
): Promise<DwellResponse> {
  const raw = await postAnalytics(
    "/api/analytics/dwell",
    token,
    request,
    signal,
  );

  const response = parseBaseResponse(raw);

  return {
    siteId: response.siteId,
    fromUtc: response.fromUtc,
    toUtc: response.toUtc,
    avgDwellMinutes: requireNumber(
      response.avgDwellMinutes,
      "avgDwellMinutes",
    ),
    dwellRecords: requireNumber(
      response.dwellRecords,
      "dwellRecords",
    ),
  };
}

export async function fetchOccupancy(
  token: string,
  request: AnalyticsRequest,
  signal?: AbortSignal,
): Promise<OccupancyResponse> {
  const raw = await postAnalytics(
    "/api/analytics/occupancy",
    token,
    request,
    signal,
  );

  const response = parseBaseResponse(raw);
  const { timezone, buckets } = parseBuckets(raw);

  return {
    siteId: response.siteId,
    fromUtc: response.fromUtc,
    toUtc: response.toUtc,
    timezone,
    buckets: buckets.map((bucket, index) => ({
      utc: requireNumber(bucket.utc, `buckets[${index}].utc`),
      local: requireString(bucket.local, `buckets[${index}].local`),
      avg: requireNumber(bucket.avg, `buckets[${index}].avg`),
    })),
  };
}

export async function fetchDemographics(
  token: string,
  request: AnalyticsRequest,
  signal?: AbortSignal,
): Promise<DemographicsResponse> {
  const raw = await postAnalytics(
    "/api/analytics/demographics",
    token,
    request,
    signal,
  );

  const response = parseBaseResponse(raw);
  const { timezone, buckets } = parseBuckets(raw);

  return {
    siteId: response.siteId,
    fromUtc: response.fromUtc,
    toUtc: response.toUtc,
    timezone,
    buckets: buckets.map((bucket, index) => ({
      utc: requireNumber(bucket.utc, `buckets[${index}].utc`),
      local: requireString(bucket.local, `buckets[${index}].local`),
      male: requireNumber(bucket.male, `buckets[${index}].male`),
      female: requireNumber(bucket.female, `buckets[${index}].female`),
    })),
  };
}
