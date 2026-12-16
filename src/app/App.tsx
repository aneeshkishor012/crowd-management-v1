
import {
  Navigate,
  Route,
  Routes,
} from "react-router";

import { lazy, Suspense } from "react";

import AppShell from "../components/layout/AppShell";
import LoginPage from "../features/auth/LoginPage";

import { AlertsProvider } from "../features/alerts/contexts/AlertsProvider";
import { RealtimeProvider } from "../features/realtime/RealtimeProvider";

import ProtectedRoute from "./ProtectedRoute";

// Pages with heavy chart code load on demand to keep first load fast.
const OverviewPage = lazy(
  () => import("../features/dashboard/pages/OverviewPage"),
);
const CrowdEntriesPage = lazy(
  () => import("../features/crowd-entries/CrowdEntriesPage"),
);

function PageLoader() {
  return (
    <div className="flex h-full flex-1 items-center justify-center text-sm text-app-text-muted">
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <RealtimeProvider>
    <AlertsProvider>
      <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* Public route */}
        <Route
          path="/login"
          element={<LoginPage />}
        />

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>

            <Route
              index
              element={<OverviewPage />}
            />

            <Route
              path="crowd-entries"
              element={<CrowdEntriesPage />}
            />

          </Route>
        </Route>

        {/* Unknown route */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
      </Suspense>
    </AlertsProvider>
    </RealtimeProvider>
  );
}
