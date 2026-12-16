/*
 * Parsing for the live occupancy socket event.
 *
 * The live event includes a site total and may also include a zone
 * count. The site total is authoritative for the dashboard.
 */

export interface LiveOccupancyUpdate {
  siteId: string | null;
  /* Zone or floor key; "site" when the event is a site-wide total. */
  areaKey: string;
  count: number;
}

const SITE_KEYS = ["siteId", "site_id", "site"];
const AREA_KEYS = ["zoneId", "zone_id", "zone", "floorId", "floor"];
const COUNT_KEYS = [
  "occupancy",
  "liveOccupancy",
  "currentOccupancy",
  "count",
  "currentCount",
  "total",
  "totalOccupancy",
  "people",
  "zoneOccupancy",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function readString(
  source: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return null;
}

function readCount(
  source: Record<string, unknown>,
  keys: string[] = COUNT_KEYS,
): number | null {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.max(0, Math.round(value));
    }
  }

  return null;
}

export function parseLiveOccupancy(
  payload: unknown,
): LiveOccupancyUpdate | null {
  if (!isRecord(payload)) return null;

  // Support either a direct payload or a payload.data object.
  const source = isRecord(payload.data) ? payload.data : payload;

  const siteCount = readCount(source, ["siteOccupancy"]);

  if (siteCount !== null) {
    return {
      siteId: readString(source, SITE_KEYS),
      areaKey: "site",
      count: siteCount,
    };
  }

  const count = readCount(source);

  if (count === null) return null;

  return {
    siteId: readString(source, SITE_KEYS),
    areaKey: readString(source, AREA_KEYS) ?? "site",
    count,
  };
}
