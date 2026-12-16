# Crowd Management System: Fix Plan (Pre-Submission)

> **Audience:** an AI coding assistant (or developer) who will apply these fixes.
> **Project:** React 19 + TypeScript + Vite 8 + Tailwind 4 + ApexCharts, `socket.io-client`.
> **Goal:** take the project from ~60% to submission-ready against the Kloudspot "Crowd Management System" problem statement.

---

## 0. How to use this document

1. Work through the fixes **in the order of the Execution Plan (section 3)**. The order matters: Fix 1 unblocks every later verification.
2. After **each** fix, run the verification commands listed under it.
3. Do **not** change the working REST contract (section 2). It was verified against the Swagger.
4. Where a fix says **BLOCKED ON INPUT**, stop and ask the owner. Do not guess.

### Severity legend

| Tag | Meaning |
|---|---|
| 🔴 BLOCKER | Must be fixed before submitting |
| 🟠 SHOULD | Costs marks if skipped |
| 🟡 POLISH | Cleanup and quality |

---

## 1. Current state (audit summary)

| Area | Status |
|---|---|
| Login (`POST /api/auth/login`) | Works. Refresh logs the user out |
| Protected routing | Works |
| Dashboard REST (footfall, dwell, occupancy, demographics) | Works, contract matches |
| Crowd Entries table + pagination | Works (11 rows/page) |
| Live Occupancy (Socket.IO) | **Not implemented** |
| Alerts (Socket.IO) | Implemented, **event name unverified** |
| Comparison indicators (vs yesterday) | **Fake** (hard-coded arrows) |
| `npm run build` | **FAILS** (4 TypeScript errors) |
| `npm run lint` | 9 errors |
| Deployment config / README / `.env.example` | Missing |
| Tests | None |

Project layout (relevant files):

```
src/
├── main.tsx
├── app/App.tsx, ProtectedRoute.tsx, router.tsx (empty), providers.tsx (empty)
├── App.tsx, App.css                      <- leftover Vite demo, unused
├── contexts/AuthContext.tsx, ThemeContext.tsx
├── services/apiClient.ts
├── components/layout/{AppShell,Sidebar,TopHeader,PageHeader}.tsx
└── features/
    ├── auth/{LoginPage.tsx, components/LoginForm.tsx, services/authService.ts, types.ts}
    ├── sites/{contexts/SitesContext.tsx, services/siteService.ts, components/SiteSelector.tsx, types.ts}
    ├── alerts/{contexts/AlertsContext.tsx, components/AlertNotificationCenter.tsx}
    ├── dashboard/{pages/OverviewPage.tsx, components/*, services/*, types/*, utils/dateRange.ts}
    └── crowd-entries/CrowdEntriesPage.tsx
```

---

## 2. API contract (verified from the Swagger. DO NOT BREAK)

**Base URL:** `https://hiring-dev.internal.kloudspot.com` (env: `VITE_API_BASE_URL`)
**Socket URL:** same host (env: `VITE_SOCKET_URL`)
**Auth:** `Authorization: Bearer <JWT>` on every endpoint except login and `/api/health`.
**Time:** always UTC epoch **milliseconds** for `fromUtc` / `toUtc`.

| Method | Path | Request body | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | 200 → `{ token }`. 401 → `{ errorMessage: "Invalid credentials" }` |
| GET | `/api/sites` | none | Array of sites, each with `siteId, name, city, country, timezone, zones[]` |
| GET | `/api/sites/{id}` | none | 404 → `{ errorMessage: "Site not found" }` |
| POST | `/api/analytics/footfall` | `{ siteId, fromUtc, toUtc }` | Counts **entries**, NOT unique visitors |
| POST | `/api/analytics/dwell` | `{ siteId, fromUtc, toUtc }` | `{ avgDwellMinutes, dwellRecords }` |
| POST | `/api/analytics/occupancy` | `{ siteId, fromUtc, toUtc }` | Hourly buckets `{ utc, local, avg }` + `timezone` |
| POST | `/api/analytics/demographics` | `{ siteId, fromUtc, toUtc }` | Hourly buckets `{ utc, local, male, female }` |
| POST | `/api/analytics/entry-exit` | `{ siteId, fromUtc, toUtc, pageSize, pageNumber }` | Paginated records |
| GET | `/api/sim/start` | none | **Starts the simulator. Socket events only flow while it runs** |
| GET | `/api/sim/stop` | none | Stops the simulator |
| GET | `/api/health`, `/api/health/secure` | none | Health checks |

**Two error body shapes exist:**
- Login and some others: `{ "errorMessage": "..." }`
- Missing or invalid token on other endpoints: `{ "message": "Missing Authorization header" }`

**Socket.IO:** the Swagger says the simulator "emits real-time events using Socket.IO" but **does not list the event names**. The problem statement describes two events:
- **Alert event**: fired on entry/exit in a zone/site. Carries action type (entry/exit), zone, site, severity.
- **Live occupancy event**: current occupancy count for a zone or floor.

> ⚠️ The exact event names and payload shapes are in the **Figma comments** (the problem statement says so). They are not in this repo or the Swagger. See Fix 2.

---

## 3. Execution plan (do in this order)

| # | Fix | Severity | Est. |
|---|---|---|---|
| 1 | Fix TypeScript build errors | 🔴 | 15 min |
| 2 | Implement Live Occupancy + verify alert event | 🔴 | 1–2 h (needs event names) |
| 3 | Persist session + handle 401 | 🔴 | 45 min |
| 4 | Real comparison indicators (vs yesterday) | 🔴 | 1 h |
| 5 | Fix API error parsing (`message` vs `errorMessage`) | 🟠 | 15 min |
| 6 | SPA rewrite config for hosting | 🟠 | 10 min |
| 7 | Env files + project README | 🟠 | 20 min |
| 8 | Fix lint errors | 🟡 | 45 min |
| 9 | Cleanup dead code and duplicate types | 🟡 | 20 min |
| 10 | Bundle size (lazy-load) | 🟡 | 20 min |
| 11 | Final verification and deploy | 🔴 | 30 min |

---

## Fix 1. TypeScript build errors 🔴

**Problem.** `npm run build` runs `tsc -b && vite build`. `tsc` fails, so hosting providers will fail the deploy. (`vite build` alone passes.)

```
src/components/layout/TopHeader.tsx(3,3): TS6133: 'Bell' is declared but its value is never read.
src/features/dashboard/components/DemographicsDonutChart.tsx(194,29): TS6133: 'seriesName' is declared but never read.
src/features/dashboard/components/DemographicsDonutChart.tsx(195,36): TS18048: 'opts' is possibly 'undefined'.
src/features/dashboard/components/DemographicsDonutChart.tsx(243,56): TS2345: 'number | null' not assignable to 'number'.
```

**Changes.**

1. `TopHeader.tsx` line 3: remove `Bell` from the `lucide-react` import (it is not used; `AlertNotificationCenter` renders the bell).
2. `DemographicsDonutChart.tsx` ~line 194, the legend formatter:
   ```ts
   // BEFORE
   formatter: (seriesName, opts) => {
     const isMale = opts.seriesIndex === 0;
   // AFTER
   formatter: (_seriesName, opts) => {
     const isMale = opts?.seriesIndex === 0;
   ```
3. `DemographicsDonutChart.tsx` ~line 243, tooltip value formatter receives `number | null`:
   ```ts
   // BEFORE
   y: { formatter: (value) => formatNumber(value), ... }
   // AFTER
   y: { formatter: (value) => formatNumber(value ?? 0), ... }
   ```

**Verify.**
```bash
npm run build      # must exit 0 with no TS errors
npm run preview    # open the app and confirm the donut chart legend and tooltip still render
```

**Done when:** `npm run build` succeeds from a clean `npm ci`.

---

## Fix 2. Live Occupancy via Socket.IO + verify alert event 🔴

**Problem.**
- `OverviewPage.tsx` hard-codes the Live Occupancy card: `value="—"`, `description="Waiting for live occupancy event"`.
- `AlertsContext.tsx` only subscribes to `socket.on("alert", ...)`. Nothing handles the live occupancy event.
- Socket event names are a guess.

### 2.0 BLOCKED ON INPUT

Ask the owner for the **Figma comments** (or a Socket.IO event log) that give:
1. The exact **event name** for alerts and for live occupancy.
2. The **payload shape** for each (fields, nesting, whether `siteId` / `zoneId` is included, whether the occupancy is per-zone or per-site).
3. Whether the client must **emit a subscribe/join event** after connecting.

If unavailable, do a discovery step: connect with a throwaway script and log every event.

```js
// scripts/socket-probe.mjs  (run: TOKEN=<jwt> node scripts/socket-probe.mjs)
import { io } from "socket.io-client";
const s = io("https://hiring-dev.internal.kloudspot.com", {
  auth: { token: process.env.TOKEN },
  transports: ["websocket"],
});
s.onAny((event, ...args) => console.log("EVENT:", event, JSON.stringify(args)));
s.on("connect", () => console.log("connected", s.id));
s.on("connect_error", (e) => console.log("connect_error", e.message));
```

Before probing, call `GET /api/sim/start` with the Bearer token so events are emitted. If the server rejects `auth: { token }`, also try the `Authorization` header via `extraHeaders` or a `query`. Record which one works. **Never log the token.**

### 2.1 Refactor: one shared socket

Currently the socket lives inside `AlertsProvider`. Live occupancy needs the same connection. Do **not** open a second socket.

Create `src/features/realtime/SocketContext.tsx` (or extend `AlertsContext`) that:
- creates the socket once per authenticated token,
- exposes `socket` and `connectionStatus`,
- disconnects on logout.

Then:
- `AlertsContext` subscribes via that socket (`ALERT_EVENT` constant).
- New `LiveOccupancyContext` (or hook `useLiveOccupancy(siteId)`) subscribes to `LIVE_OCCUPANCY_EVENT`.

Put event names in one file so they are easy to correct:

```ts
// src/features/realtime/events.ts
export const ALERT_EVENT = "alert";                 // CONFIRM from Figma
export const LIVE_OCCUPANCY_EVENT = "live_occupancy"; // CONFIRM from Figma
```

### 2.2 Live occupancy hook (shape; adapt to the real payload)

```ts
export function useLiveOccupancy(siteId: string | null) {
  const { socket } = useSocket();
  const [count, setCount] = useState<number | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!socket || !siteId) return;
    const handler = (payload: unknown) => {
      const parsed = parseLiveOccupancy(payload);   // validate like the REST parsers do
      if (!parsed || parsed.siteId !== siteId) return;
      setCount(parsed.occupancy);
      setUpdatedAt(Date.now());
    };
    socket.on(LIVE_OCCUPANCY_EVENT, handler);
    return () => { socket.off(LIVE_OCCUPANCY_EVENT, handler); };
  }, [socket, siteId]);

  return { count, updatedAt };
}
```

Rules:
- Validate the payload defensively (`isRecord`, `typeof === "number"`), same style as `analyticsService.ts`.
- If occupancy arrives **per zone**, sum zones for the selected site, or show the per-zone value if the design says so.
- Reset `count` to `null` when the selected site changes.
- Fallback: before the first event arrives, seed the card with the **latest occupancy bucket** from the REST response (`buckets.at(-1)?.avg`) and label it clearly. Do not show a bare "—" forever.

### 2.3 Wire into the dashboard

In `OverviewPage.tsx`, replace the hard-coded Live Occupancy `MetricCard`:
- `value`: live count (or fallback), formatted with `formatNumber`.
- `description`: "Updated just now" / connection state ("Connecting…", "Reconnecting…") derived from `connectionStatus`.

Optionally push live updates into the last point of the occupancy chart (the chart already draws a "LIVE" annotation at the latest REST point).

### 2.4 Alerts

- Confirm `ALERT_EVENT` and the payload field names (`actionType` / `action`, `zoneName`, `siteName`, `severity`, `personName`). The current `normalizeAlert` tries many aliases; once the real shape is known, **simplify to the real fields**.
- Filter or label alerts by selected site if the payload includes `siteId`.

### 2.5 Simulator note

Live events only flow while the simulator runs. Add a **dev-only** helper (not shown in production UI), or document in the README: "call `GET /api/sim/start` with a valid token before testing live features".

**Verify.**
1. Start simulator, log in, open dashboard.
2. Live Occupancy card shows a number and changes without a refresh.
3. Alert bell badge increments; drawer shows entry/exit with correct zone, severity.
4. Switch site: live value resets and follows the new site.
5. Log out: socket disconnects (check the Network tab → WS closes).
6. Only **one** WebSocket connection exists.

**Done when:** all six checks pass.

---

## Fix 3. Persist session + handle 401 🔴

**Problem.**
- `AuthContext.tsx` stores the JWT in React state only, so a browser refresh logs the user out.
- No code reacts to an expired or invalid token. Requests fail with generic errors and the user stays on a broken page.

**Changes.**

1. **Persist the token in `sessionStorage`** (cleared when the tab closes; safer than `localStorage`). Wrap every access in try/catch.
   ```ts
   const KEY = "cms.auth.token";
   const readToken = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
   const writeToken = (t: string | null) => {
     try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* ignore */ }
   };
   // useState(() => readToken()) ; login → writeToken(token) ; logout → writeToken(null)
   ```
2. **Validate expiry on boot.** Decode the JWT payload (base64url, no library needed) and read `exp` (seconds). If expired, discard it. Do not trust this for security; the server stays the authority.
3. **Global 401 handling.** In `apiClient.ts`, on `response.status === 401`, throw a typed error `class UnauthorizedError extends Error {}`. In `AuthContext`, register an `onUnauthorized` callback (or use a small event emitter) that calls `logout()`. `ProtectedRoute` then redirects to `/login`. Preserve `state.from` so the user returns to the page.
4. Show a one-line notice on the login page after a forced logout ("Your session expired. Please sign in again.").
5. Do not log the token anywhere (the statement forbids exposing credentials).

**Verify.**
- Log in, refresh the page: still signed in.
- Manually set an invalid token in `sessionStorage`, reload: lands on `/login`.
- Logout clears `sessionStorage`, closes the socket.
- Close the tab, reopen: signed out.

---

## Fix 4. Real comparison indicators (vs yesterday) 🔴

**Problem.** The three KPI cards use hard-coded `trendDirection="up" | "down"`. The statement requires "comparison indicators" and the question "Is today busier than yesterday?".

**Changes.**

1. Extend `dateRange.ts` with `getYesterdayUtcRange(timeZone, now)`:
   - `fromUtc` = yesterday 00:00 in the site timezone.
   - `toUtc` = **the same elapsed time of day** as now, one day earlier (`now - 24h`, adjusted for the zone), so the comparison is fair. Comparing a full yesterday to a partial today always shows "down".
2. In `OverviewPage.tsx`, also fetch yesterday's footfall and dwell (and optionally occupancy average) in the same `Promise.allSettled`, keeping per-request error isolation.
3. Compute percentage change:
   ```ts
   function pctChange(today: number, yesterday: number) {
     if (yesterday === 0) return today === 0 ? 0 : null; // null = not comparable
     return ((today - yesterday) / yesterday) * 100;
   }
   ```
4. Update `MetricCard` so the arrow and colour derive from the **sign** of the change, and the description shows e.g. `▲ 12.4% vs yesterday`. Handle `null` (show "No comparison data") and `0` (flat, neutral colour). For dwell time, decide whether "up" is good or bad. Keep colours neutral or document the choice.
5. Remove the hard-coded `trendDirection` props.

**Verify.** Mock two responses (today > yesterday, today < yesterday); arrows and colours flip correctly. A zero yesterday does not render `Infinity%` or `NaN%`.

---

## Fix 5. API error parsing 🟠

**Problem.** `apiClient.ts` reads only `errorMessage`. Many 401s return `{ "message": "Missing Authorization header" }`, so users see "Request failed with status 401."

**Change** (in `apiRequest`):
```ts
const bodyMessage =
  isRecord(payload) &&
  (typeof payload.errorMessage === "string" ? payload.errorMessage
   : typeof payload.message === "string" ? payload.message : null);
const errorMessage = bodyMessage ?? `Request failed with status ${response.status}.`;
```
Also make `authService.ts` use the shared `apiRequest` (or share the same parsing) so there is one error-handling path. Keep its friendly "Unable to connect…" network message.

**Verify.** Call a protected endpoint with no token in dev tools; the UI shows the server message.

---

## Fix 6. SPA rewrites for hosting 🟠

**Problem.** The app uses `BrowserRouter`. On Netlify/Vercel, opening or refreshing `/crowd-entries` returns 404 without a rewrite rule.

**Add the file for the chosen host** (only one is needed):

- **Netlify:** `public/_redirects`
  ```
  /*    /index.html   200
  ```
- **Vercel:** `vercel.json` in the project root
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- **Render (static):** add a Rewrite rule `/*` → `/index.html` in the dashboard.

**Hosting settings:** build command `npm run build`, publish directory `dist`.
**Environment variables to set in the host dashboard** (`.env.local` is gitignored and is not deployed):
```
VITE_API_BASE_URL=https://hiring-dev.internal.kloudspot.com
VITE_SOCKET_URL=https://hiring-dev.internal.kloudspot.com
```
Vite inlines `VITE_*` values at **build time**, so set them before building.

**Verify.** On the deployed URL, open `/crowd-entries` directly and refresh: no 404.

---

## Fix 7. Env example + project README 🟠

1. Create `.env.example` (commit it; `*.local` stays gitignored):
   ```
   # REST API
   VITE_API_BASE_URL=https://hiring-dev.internal.kloudspot.com
   # Socket.IO real-time connection
   VITE_SOCKET_URL=https://hiring-dev.internal.kloudspot.com
   ```
2. Replace the default Vite `README.md` with the project README (a ready-made one is provided separately as `README.md`). Fill in the live URL and test credentials placeholders.

---

## Fix 8. Lint errors 🟡

`npm run lint` reports 9 errors in 3 families:

| Rule | Files | Fix |
|---|---|---|
| `@typescript-eslint/no-unused-vars` | `TopHeader.tsx` (`Bell`) | Fixed by Fix 1 |
| `react-refresh/only-export-components` | `AuthContext.tsx:79`, `ThemeContext.tsx:86`, `AlertsContext.tsx:414`, `SitesContext.tsx:135` | Move the `useAuth` / `useTheme` / `useAlerts` / `useSites` hooks to separate files (e.g. `useAuth.ts`) or disable the rule for context files in `eslint.config.js`. Moving is cleaner. |
| `react-hooks/set-state-in-effect` | `OverviewPage.tsx:116`, `CrowdEntriesPage.tsx:329`, `SitesContext.tsx:49`, `AlertsContext.tsx:273` | Avoid calling `setState` synchronously in the effect's early-return branch. Options: derive "empty" state during render (`const view = isReady ? data : EMPTY`), key the component by site, or move the reset into the cleanup / event handler. |

Do not blanket-disable `set-state-in-effect`. Prefer the derived-state approach, because it also removes flicker.

**Verify.** `npm run lint` exits 0.

---

## Fix 9. Cleanup 🟡

- Delete `src/App.tsx` and `src/App.css` (unused Vite demo; the real app is `src/app/App.tsx`). Confirm no import of `./App.css` remains.
- Delete empty `src/app/router.tsx` and `src/app/providers.tsx`, or use them (move the provider stack from `main.tsx` into `providers.tsx`).
- `src/features/dashboard/types/entryExit.ts` declares `EntryExitRequest`, `EntryExitRecord`, `EntryExitResponse` **twice**. Keep a single copy (the second, with `gender`).
- Remove unused dependencies if not used: `recharts` (charts use ApexCharts), and either **write tests or remove** `msw`, `vitest`, `@playwright/test`, `@testing-library/*`, `@vitejs/devtools*`. Run `grep -r "recharts" src` first.
- `APIResponds/` holds sample JSON; keep it only if documented in the README, otherwise move it to `docs/sample-responses/`.

**Verify.** `npm run build && npm run lint` still pass.

---

## Fix 10. Bundle size 🟡

Single JS chunk is ~1.34 MB (403 KB gzip). Dashboard target is 2–5 s.

- Lazy-load routes:
  ```tsx
  const OverviewPage = lazy(() => import("../features/dashboard/pages/OverviewPage"));
  const CrowdEntriesPage = lazy(() => import("../features/crowd-entries/CrowdEntriesPage"));
  // wrap <Routes> content in <Suspense fallback={<PageLoader />}>
  ```
- Remove `recharts` if unused (Fix 9).
- Optional: `build.rolldownOptions.output.codeSplitting` (or `manualChunks`) to split `apexcharts`.

**Verify.** `npm run build` shows multiple chunks; the first load transfers noticeably less.

---

## Fix 11. Final verification and deploy 🔴

Run this checklist top to bottom.

**Static checks**
- [ ] `npm ci` from a clean clone works
- [ ] `npm run build` exits 0
- [ ] `npm run lint` exits 0
- [ ] No `console.log` of tokens or credentials: `grep -rn "console\." src`

**Functional checks (against the live API, simulator running)**
- [ ] Wrong password shows an inline error; correct login lands on the dashboard
- [ ] Password visibility toggle works
- [ ] Refresh keeps the session; expired or invalid token returns to `/login`
- [ ] Dashboard shows Live Occupancy (updates live), Footfall, Avg Dwell with real vs-yesterday comparisons
- [ ] Occupancy timeline and Male/Female demographics charts render
- [ ] Crowd Entries: name, gender, entry, exit, dwell; pagination works; "still inside" visitors show `--` for exit
- [ ] Alerts: bell badge, drawer, mark read, clear
- [ ] Site switch refreshes everything, including live values
- [ ] Logout works and the socket closes
- [ ] Works at 1280, 1440 and 1920 px desktop widths
- [ ] Loading, error and empty states exist for every request

**Deployment**
- [ ] Deployed to Netlify / Vercel / Render
- [ ] Env vars set in the host dashboard
- [ ] Direct URL to `/crowd-entries` and refresh work
- [ ] README has live URL, setup steps, env vars, and test credentials note

---

## Appendix A. Architecture notes to preserve

- **Auth:** JWT in context; `ProtectedRoute` guards all routes except `/login`.
- **Data flow:** `SitesContext` loads sites → user picks a site → pages call analytics endpoints with `siteId` and a "today" range computed in the **site's timezone** (`dateRange.ts`).
- **Resilience:** dashboard uses `Promise.allSettled` so one failed endpoint does not blank the page. Keep this.
- **Validation:** every API response is parsed defensively. Follow the same pattern for socket payloads.
- **Aborts:** requests use `AbortController`; keep cleanup on unmount and site change.

## Appendix B. Things NOT to do

- Do not poll REST endpoints to fake live occupancy (the statement requires Socket.IO, "without relying on repeated API polling").
- Do not store the token in `localStorage` or put it in a URL or query string.
- Do not log tokens, passwords or full request headers.
- Do not invent socket event names. Get them from Figma or the probe script.
- Do not rename API fields; the backend contract is fixed.