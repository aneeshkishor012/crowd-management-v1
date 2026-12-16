# Crowd Management System

A React dashboard for live and historical crowd analytics. Users sign in, view live occupancy, today's footfall, average dwell time, occupancy and demographic trends, and inspect individual entry/exit records.

**Live demo:** `<add deployed URL>`
**Test credentials:** `<provided separately>`

## Features

- **Login:** email / login ID, masked password with a visibility toggle, inline error on failure
- **Overview dashboard:** Live Occupancy, Today's Footfall, Average Dwell Time (with comparison vs yesterday), occupancy timeline, demographics donut and Male/Female timeline
- **Crowd Entries:** paginated visit records with name, gender, entry, exit and dwell time
- **Real-time alerts:** Socket.IO entry/exit alerts with severity, shown in a notification drawer
- **Multi-site:** site selector; all data uses the selected site's timezone
- **Light / dark theme**
- **Protected routes:** every page except login requires authentication

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, ApexCharts, React Router, Socket.IO client.

## Getting started

```bash
npm ci
cp .env.example .env.local   # then edit if needed
npm run dev
```

### Environment variables

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | REST API base URL |
| `VITE_SOCKET_URL` | Socket.IO server URL |
| `VITE_SOCKET_ALERT_EVENT` | *(optional)* alert event name, default `alert` |
| `VITE_SOCKET_OCCUPANCY_EVENT` | *(optional)* live occupancy event name, default `live_occupancy` |

Vite inlines these at **build time**. On a hosting provider, set them in its dashboard before building.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Backend APIs used

All endpoints except login require `Authorization: Bearer <token>`. Times are UTC epoch milliseconds.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/login` | Authenticate |
| `GET /api/sites` | List sites and timezones |
| `POST /api/analytics/footfall` | Entries in a period |
| `POST /api/analytics/dwell` | Average dwell (minutes) |
| `POST /api/analytics/occupancy` | Hourly occupancy |
| `POST /api/analytics/demographics` | Hourly male/female counts |
| `POST /api/analytics/entry-exit` | Paginated visit records |

Live occupancy and alerts arrive over Socket.IO. **Live events only flow while the backend simulator is running** (`GET /api/sim/start` with a valid token).

## Project structure

```
src/
├── app/            routing and protected routes
├── components/     shared layout (sidebar, header, shell)
├── contexts/       auth and theme state
├── services/       API client
└── features/
    ├── auth/           login
    ├── sites/          site list and selector
    ├── realtime/       shared Socket.IO connection, live occupancy
    ├── alerts/         alert notifications
    ├── dashboard/      overview page, charts, analytics services
    └── crowd-entries/  entry/exit table
```

## Deployment

Build command `npm run build`, publish directory `dist`. This is a single-page app, so add a rewrite of all paths to `index.html`:

- Netlify: `public/_redirects` containing `/*  /index.html  200`
- Vercel: `vercel.json` with a rewrite to `/index.html`

## Security notes

- The session token is kept in `sessionStorage` and cleared on logout or a 401 response.
- Tokens and credentials are never logged.

## Assumptions and limitations

- The problem statement's Socket.IO example listens for `alert` and `live_occupancy`. The live occupancy event includes `siteId`, `siteOccupancy`, `zoneId`, `zoneOccupancy`, `ts`, and `genderCount`; the dashboard uses `siteOccupancy` as the total rather than adding zone counts. The example shows no join/subscribe emit. Event names can be overridden with the optional env vars above. In dev mode, received event names and payloads are logged to the browser console.
- Until the first live occupancy event arrives, the Live Occupancy card shows the latest hourly average from the REST API and says so.
- The "vs yesterday" indicators compare today so far with yesterday up to the same local time of day.
- `APIResponds/` holds sample API responses used as reference.

- Footfall counts entry events, not unique visitors (per the API docs).
- Dashboard and entries show "today" in the selected site's timezone.
