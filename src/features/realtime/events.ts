/*
 * Socket.IO event names.
 *
 * The problem statement's Socket.IO example subscribes to `alert` and
 * `live_occupancy`. The live occupancy payload includes `siteId`,
 * `siteOccupancy`, `zoneId`, `zoneOccupancy`, `ts`, and `genderCount`.
 * The example does not show a join/subscribe emit. Override the event
 * names if the backend differs:
 *
 *   VITE_SOCKET_ALERT_EVENT=<name>
 *   VITE_SOCKET_OCCUPANCY_EVENT=<name>
 */
export const ALERT_EVENT: string =
  import.meta.env.VITE_SOCKET_ALERT_EVENT?.trim() || "alert";

export const LIVE_OCCUPANCY_EVENT: string =
  import.meta.env.VITE_SOCKET_OCCUPANCY_EVENT?.trim() ||
  "live_occupancy";
