
import { useState } from "react";
import { Outlet } from "react-router";

import { SitesProvider } from "../../features/sites/contexts/SitesProvider";

import Sidebar from "./Sidebar";
import TopHeader from "./TopHeader";

function AppShellLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => !current);
  };

  return (
    <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-app-bg text-app-text">

      {/* Fixed application sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
      />

      {/* Application content */}
      <div className="flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

        {/* Fixed top header */}
        <div className="shrink-0">
          <TopHeader />
        </div>

        {/* Page viewport */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4 md:p-6">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <SitesProvider>
      <AppShellLayout />
    </SitesProvider>
  );
}
