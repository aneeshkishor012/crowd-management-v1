
import {
  Bell,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";

import SiteSelector from "../../features/sites/components/SiteSelector";
import { useTheme } from "../../contexts/ThemeContext";
import AlertNotificationCenter from "../../features/alerts/components/AlertNotificationCenter";

export default function TopHeader() {
  const { theme, toggleTheme } = useTheme();

  const isDarkMode = theme === "dark";

  return (
    <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-app-border bg-app-surface px-5 md:px-7">

      {/* Application title and dynamic site selector */}
      <div className="flex min-w-0 items-center gap-4">
        <h2 className="truncate text-lg font-semibold text-app-text">
          Crowd Solutions
        </h2>

        <div className="hidden h-8 border-l border-app-border sm:block" />

        <SiteSelector />
      </div>

      {/* Header actions */}
      <div className="flex shrink-0 items-center gap-3">

        {/* Light / Dark theme switch */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            isDarkMode
              ? "Switch to light theme"
              : "Switch to dark theme"
          }
          title={
            isDarkMode
              ? "Switch to light theme"
              : "Switch to dark theme"
          }
          className="flex size-10 items-center justify-center rounded-full border border-app-border text-app-text transition-colors hover:bg-app-surface-muted"
        >
          {isDarkMode ? (
            <Sun size={20} />
          ) : (
            <Moon size={20} />
          )}
        </button>

        {/* Language display */}
        <div className="flex items-center gap-1 rounded-full border border-app-border p-1">
          <span className="rounded-full bg-app-primary px-3 py-2 text-xs font-medium text-white">
            En
          </span>

          <span className="px-2 text-sm text-app-text-muted">
            ع
          </span>
        </div>

        {/* Notifications */}
        <AlertNotificationCenter />

        {/* User profile */}
        <div
          className="flex size-10 items-center justify-center rounded-full bg-app-surface-muted text-app-text-muted"
          aria-label="User profile"
        >
          <UserRound size={21} />
        </div>

      </div>
    </header>
  );
}
