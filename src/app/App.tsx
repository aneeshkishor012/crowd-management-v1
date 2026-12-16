import { lazy, Suspense } from "react";
import {
  Navigate,
  Route,
  Routes,
} from "react-router";

import AppShell from "../components/layout/AppShell";
import LoginPage from "../features/auth/LoginPage";
import ProtectedRoute from "./ProtectedRoute";
import { AlertsProvider } from "../features/alerts/contexts/AlertsProvider";

// Load heavy protected pages only when their routes are requested.
// This keeps the login route lightweight and avoids a blank screen
// while the dashboard's chart dependencies are downloaded.
const OverviewPage = lazy(
  () => import("../features/dashboard/pages/OverviewPage"),
);

const CrowdEntriesPage = lazy(
  () => import("../features/crowd-entries/CrowdEntriesPage"),
);

function RouteLoading({ label }: { label: string }) {
  return (
    <section
      className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 bg-[#F7F8FA] text-[#1D1D1B] dark:bg-app-bg dark:text-app-text"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span
        aria-hidden="true"
        className="size-9 animate-spin rounded-full border-[3px] border-[#D7E5E4] border-t-[#009490]"
      />
      <p className="text-sm font-medium">{label}</p>
    </section>
  );
}

export default function App() {
  return (
    <AlertsProvider>
      <Routes>
        {/* Public route */}
        <Route
          path="/login"
          element={<LoginPage />}
        />

        {/* All application pages require authentication */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route
              index
              element={
                <Suspense fallback={<RouteLoading label="Loading dashboard…" />}>
                  <OverviewPage />
                </Suspense>
              }
            />

            <Route
              path="crowd-entries"
              element={
                <Suspense fallback={<RouteLoading label="Loading crowd entries…" />}>
                  <CrowdEntriesPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        {/* Redirect unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </AlertsProvider>
  );
}
