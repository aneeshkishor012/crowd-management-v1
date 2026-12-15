
import {
  Navigate,
  Route,
  Routes,
} from "react-router";

import AppShell from "../components/layout/AppShell";
import OverviewPage from "../features/dashboard/pages/OverviewPage";
import CrowdEntriesPage from "../features/crowd-entries/CrowdEntriesPage";
import LoginPage from "../features/auth/LoginPage";

import { AlertsProvider } from "../features/alerts/contexts/AlertsContext";

import ProtectedRoute from "./ProtectedRoute";

export default function App() {
  return (
    <AlertsProvider>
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
    </AlertsProvider>
  );
}
