import { Bell, MapPin, X } from "lucide-react";

import {
  type AlertItem,
  type AlertSeverity,
} from "../contexts/alertsContext";
import { useAlerts } from "../contexts/useAlerts";

function getSeverityClasses(severity: AlertSeverity): string {
  switch (severity) {
    case "high":
      return "bg-[#B42018] text-white";
    case "medium":
      return "bg-[#FF9900] text-white";
    case "low":
      return "bg-[#00AB7B] text-white";
    default:
      return "bg-[#6B7280] text-white";
  }
}

function getConnectionLabel(status: string): string {
  switch (status) {
    case "connected":
      return "Connected";
    case "connecting":
      return "Connecting...";
    case "reconnecting":
      return "Reconnecting...";
    case "error":
      return "Connection error";
    case "not-configured":
      return "Socket URL not configured";
    default:
      return "Disconnected";
  }
}

function getActionLabel(action: string): string {
  if (action === "Entry") return "Entered";
  if (action === "Exit") return "Exited";
  return action;
}

function getSeverityLabel(severity: AlertSeverity): string {
  return severity.charAt(0).toUpperCase() + severity.slice(1);
}

function AlertCard({
  alert,
  isLatest,
  onRead,
}: {
  alert: AlertItem;
  isLatest: boolean;
  onRead: (id: string) => void;
}) {
  const actionLabel = getActionLabel(alert.action);
  const severityLabel = getSeverityLabel(alert.severity);

  return (
    <button
      type="button"
      onClick={() => onRead(alert.id)}
      aria-label={`Mark alert for ${alert.visitorName} as read`}
      className={`flex h-[102px] w-full shrink-0 flex-col gap-2 rounded-2xl border px-3 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009490] focus-visible:ring-offset-2 ${
        isLatest
          ? "border-[#009490] bg-[#CEF2F1] dark:bg-teal-500/15"
          : "border-[#D2D4D9] bg-white dark:border-app-border dark:bg-app-surface"
      }`}
    >
      {/* Alert metadata row: action and received time */}
      <div className="flex h-[14px] w-full min-w-0 items-center justify-between gap-4">
        <span className="min-w-0 truncate text-[14px] font-light leading-[14px] tracking-[0.1px] text-[#1E1E1F] dark:text-app-text">
          {actionLabel}
        </span>
        <time className="shrink-0 text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#1E1E1F] dark:text-app-text">
          {alert.timeLabel}
        </time>
      </div>

      {/* Visitor and location / severity details */}
      <div className="flex h-12 w-full flex-col gap-2">
        <div className="flex h-[18px] min-w-0 items-center">
          <p className="w-full truncate text-[16px] font-medium leading-[18px] tracking-[0.1px] text-[#1E1E1F] dark:text-app-text">
            {alert.visitorName}
          </p>
        </div>

        <div className="flex h-[22px] w-full min-w-0 items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1 text-[14px] font-light leading-3 tracking-[0.1px] text-[#1E1E1F] dark:text-app-text">
            <MapPin size={16} strokeWidth={1.5} className="shrink-0" />
            <span className="truncate">{alert.zone}</span>
          </span>

          <span
            className={`inline-flex h-[22px] shrink-0 items-center justify-center rounded px-2 text-[12px] font-medium leading-[10px] ${getSeverityClasses(alert.severity)}`}
          >
            {severityLabel}
          </span>
        </div>
      </div>
    </button>
  );
}

export default function AlertNotificationCenter() {
  const {
    alerts,
    unreadCount,
    isDrawerOpen,
    connectionStatus,
    toggleDrawer,
    closeDrawer,
    markAlertRead,
  } = useAlerts();

  return (
    <>
      {/* Notification bell */}
      <button
        type="button"
        onClick={toggleDrawer}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isDrawerOpen}
        aria-haspopup="dialog"
        className="relative flex size-10 items-center justify-center rounded-full text-app-text transition hover:bg-app-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009490]"
        title="Notifications"
      >
        <Bell size={28} strokeWidth={1.5} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF5E61] px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Alerts drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100]">
          {/* Figma backdrop: rgba(0, 0, 0, 0.4) */}
          <button
            type="button"
            aria-label="Close notifications"
            onClick={closeDrawer}
            className="absolute inset-0 cursor-default bg-black/40"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="alerts-title"
            className="fixed bottom-0 right-0 top-0 z-[101] flex h-dvh max-h-dvh w-[min(320px,100vw)] flex-col gap-3 overflow-hidden rounded-tl-2xl bg-white px-3 py-5 shadow-2xl dark:bg-app-surface"
          >
            {/* Drawer header: 296 x 28px */}
            <div className="flex h-7 w-full shrink-0 items-center justify-between gap-2">
              <h2
                id="alerts-title"
                className="text-[18px] font-semibold leading-7 text-[#1F2A37] dark:text-app-text"
              >
                Alerts
              </h2>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close alerts"
                className="flex size-5 shrink-0 items-center justify-center rounded text-[#030303] transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009490] dark:text-app-text dark:hover:bg-white/10"
              >
                <X size={20} strokeWidth={1.8} />
              </button>
            </div>

            {/* Scrollable alert list; drawer heading remains fixed */}
            <div className="min-h-0 w-[calc(100%+15px)] flex-1 space-y-3 overflow-y-auto overscroll-contain pb-1">
              {alerts.length > 0 ? (
                alerts.map((alert, index) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    isLatest={index === 0}
                    onRead={markAlertRead}
                  />
                ))
              ) : (
                <div className="flex min-h-[250px] flex-col items-center justify-center px-5 text-center">
                  <div className="flex size-12 items-center justify-center rounded-full bg-[#F3F4F6] dark:bg-app-surface-muted">
                    <Bell size={22} className="text-[#6B7280] dark:text-app-text-muted" />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#1F2A37] dark:text-app-text">
                    No alerts yet
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-[#6B7280] dark:text-app-text-muted">
                    New visitor entry and exit alerts will appear here when the real-time service sends them.
                  </p>

                  {connectionStatus !== "connected" && (
                    <p className="mt-3 text-xs text-app-warning">
                      {getConnectionLabel(connectionStatus)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
