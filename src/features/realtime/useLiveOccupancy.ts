import { useState } from "react";

import { LIVE_OCCUPANCY_EVENT } from "./events";
import { parseLiveOccupancy } from "./liveOccupancy";
import { useSocketEvent } from "./useSocket";

interface LiveState {
  siteId: string;
  areas: Record<string, number>;
  updatedAt: number;
}

export interface LiveOccupancy {
  /* Current people count for the site, or null before the first event. */
  count: number | null;
  /* Epoch ms of the last event received for this site. */
  updatedAt: number | null;
}

/*
 * Live occupancy for the selected site, updated by socket events.
 * Zone/floor events are summed into a site total. State belongs to one
 * site, so switching sites starts again from "no data".
 */
export function useLiveOccupancy(siteId: string | null): LiveOccupancy {
  const [state, setState] = useState<LiveState | null>(null);

  useSocketEvent(LIVE_OCCUPANCY_EVENT, (payload) => {
    if (!siteId) return;

    const update = parseLiveOccupancy(payload);

    // Ignore events for other sites. Events without a site id are
    // treated as belonging to the selected site.
    if (!update || (update.siteId && update.siteId !== siteId)) {
      return;
    }

    setState((current) => {
      const areas =
        current && current.siteId === siteId ? current.areas : {};

      // A site-wide total replaces everything else.
      if (update.areaKey === "site") {
        return {
          siteId,
          areas: { site: update.count },
          updatedAt: Date.now(),
        };
      }

      const zoneAreas = Object.fromEntries(
        Object.entries(areas).filter(([key]) => key !== "site"),
      );

      return {
        siteId,
        areas: { ...zoneAreas, [update.areaKey]: update.count },
        updatedAt: Date.now(),
      };
    });
  });

  if (!siteId || !state || state.siteId !== siteId) {
    return { count: null, updatedAt: null };
  }

  return {
    count: Object.values(state.areas).reduce(
      (total, value) => total + value,
      0,
    ),
    updatedAt: state.updatedAt,
  };
}
