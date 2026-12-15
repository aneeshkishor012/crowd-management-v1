
import { apiRequest } from "../../../services/apiClient";

import type { Site, SiteZone } from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function parseSites(response: unknown): Site[] {
  if (!Array.isArray(response)) {
    throw new Error("Unexpected Sites API response. Expected an array.");
  }

  return response.map((site, index): Site => {
    if (
      !isRecord(site) ||
      typeof site.siteId !== "string" ||
      typeof site.name !== "string" ||
      typeof site.city !== "string" ||
      typeof site.country !== "string" ||
      typeof site.timezone !== "string" ||
      !Array.isArray(site.zones)
    ) {
      throw new Error(`Invalid site data received at index ${index}.`);
    }

    const zones: SiteZone[] = site.zones.map((zone, zoneIndex) => {
      if (
        !isRecord(zone) ||
        typeof zone.zoneId !== "string" ||
        typeof zone.name !== "string" ||
        typeof zone.securityLevel !== "string"
      ) {
        throw new Error(
          `Invalid zone data for site at index ${index}, zone ${zoneIndex}.`,
        );
      }

      return {
        zoneId: zone.zoneId,
        name: zone.name,
        securityLevel: zone.securityLevel,
      };
    });

    return {
      siteId: site.siteId,
      name: site.name,
      city: site.city,
      country: site.country,
      timezone: site.timezone,
      zones,
    };
  });
}

export async function fetchSites(
  token: string,
  signal?: AbortSignal,
): Promise<Site[]> {
  const response = await apiRequest<unknown>("/api/sites", {
    method: "GET",
    token,
    signal,
  });

  return parseSites(response);
}
