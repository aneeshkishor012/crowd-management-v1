
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import {
  useAlerts,
  type AlertItem,
  type AlertSeverity,
} from "../contexts/AlertsContext";

function getSeverityClasses(severity: AlertSeverity) {
  switch (severity) {
    case "high":
      return "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300";

    case "medium":
      return "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300";

    case "low":
      return "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300";

    default:
      return "bg-app-surface-muted text-app-text-muted";
  }
}

function getConnectionLabel(status: string): string {
  switch (status) {
    case "connected":
      return "Connected";

    case "connecting":
      return "Connecting...";

    case "error":
      return "Connection error";

    case "not-configured":
      return "Socket URL not configured";

    default:
      return "Disconnected";
  }
}

function AlertConnectionIndicator({
  status,
}: {
  status: string;
}) {
  const connected = status === "connected";
  const connecting = status === "connecting";

  return (
    <div className="flex items-center gap-2">
      {connected ? (
        <Wifi size={14} className="text-app-success" />
      ) : connecting ? (
        <Activity size={14} className="animate-pulse text-app-warning" />
      ) : (
        <WifiOff size={14} className="text-app-text-muted" />
      )}

      <span className="text-xs text-app-text-muted">
        {getConnectionLabel(status)}
      </span>
    </div>
  );
}

function AlertCard({
  alert,
  onRead,
}: {
  alert: AlertItem;
  onRead: (id: string) => void;
}) {
  const isEntry = alert.action === "Entry";

  const ActionIcon = isEntry
    ? ArrowDownLeft
    : ArrowUpRight;

  return (
    <article
      className={`relative flex gap-3 border-b border-app-border p-4 transition-colors ${
        alert.isRead
          ? "bg-app-surface"
          : "bg-app-surface-muted/70"
      }`}
    >
      {!alert.isRead && (
        <span className="absolute left-1 top-5 size-1.5 rounded-full bg-app-primary" />
      )}

      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
          isEntry
            ? "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
            : alert.action === "Exit"
              ? "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
              : "bg-app-surface-muted text-app-text-muted"
        }`}
      >
        <ActionIcon size={18} />
      </div>

      <div className="min-w-0 flex-1">

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-app-text">
            {alert.visitorName}
          </p>

          <span
            className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${getSeverityClasses(alert.severity)}`}
          >
            {alert.severity}
          </span>
        </div>

        <p className="mt-1 text-sm text-app-text">
          {alert.action}
        </p>

        <p className="mt-1 break-words text-xs text-app-text-muted">
          {alert.site}
        </p>

        <p className="mt-1 break-words text-xs text-app-text-muted">
          Zone: {alert.zone}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2">
          <time className="text-[11px] text-app-text-muted">
            {alert.timeLabel}
          </time>

          {!alert.isRead && (
            <button
              type="button"
              onClick={() => onRead(alert.id)}
              className="text-[11px] font-medium text-app-primary hover:underline"
            >
              Mark read
            </button>
          )}
        </div>

      </div>
    </article>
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
    markAllRead,
    clearAlerts,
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
        className="relative flex size-10 items-center justify-center rounded-full text-app-text transition hover:bg-app-surface-muted"
        title="Notifications"
      >
        <Bell size={22} strokeWidth={1.8} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[17px] items-center justify-center rounded-full bg-red-500 px-1 py-0.5 text-[10px] font-semibold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Alerts drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100]">

          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close notifications"
            onClick={closeDrawer}
            className="absolute inset-0 cursor-default bg-black/20"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="alerts-title"
            className="fixed right-3 top-[84px] flex max-h-[calc(100dvh-100px)] w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-xl border border-app-border bg-app-surface shadow-2xl sm:right-5"
          >

            {/* Drawer header */}
            <div className="shrink-0 border-b border-app-border p-4">

              <div className="flex items-center justify-between gap-3">

                <div>
                  <div className="flex items-center gap-2">
                    <h2
                      id="alerts-title"
                      className="text-base font-semibold text-app-text"
                    >
                      Alerts
                    </h2>

                    {unreadCount > 0 && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-300">
                        {unreadCount} new
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-app-text-muted">
                    Real-time visitor activity
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close alerts"
                  className="rounded-md p-2 text-app-text-muted transition hover:bg-app-surface-muted hover:text-app-text"
                >
                  <X size={19} />
                </button>

              </div>

              {/* Socket connection status */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <AlertConnectionIndicator
                  status={connectionStatus}
                />

                <div className="flex items-center gap-3">

                  <button
                    type="button"
                    disabled={unreadCount === 0}
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-xs font-medium text-app-primary hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckCheck size={14} />
                    Read all
                  </button>

                  <button
                    type="button"
                    disabled={alerts.length === 0}
                    onClick={clearAlerts}
                    className="flex items-center gap-1 text-xs font-medium text-app-text-muted hover:text-app-danger disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={13} />
                    Clear
                  </button>

                </div>
              </div>

            </div>

            {/* Alert list */}
            <div className="min-h-0 flex-1 overflow-y-auto">

              {alerts.length > 0 ? (
                alerts.map((alert) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    onRead={markAlertRead}
                  />
                ))
              ) : (
                <div className="flex min-h-[250px] flex-col items-center justify-center p-8 text-center">

                  <div className="flex size-12 items-center justify-center rounded-full bg-app-surface-muted">
                    <Bell
                      size={22}
                      className="text-app-text-muted"
                    />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-app-text">
                    No alerts yet
                  </h3>

                  <p className="mt-2 max-w-[270px] text-xs leading-5 text-app-text-muted">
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

            {/* Drawer footer */}
            <div className="shrink-0 border-t border-app-border px-4 py-3">
              <p className="text-center text-[11px] text-app-text-muted">
                Showing the latest {alerts.length} received alerts.
              </p>
            </div>

          </aside>
        </div>
      )}
    </>
  );
}
