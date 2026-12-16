const KLOUDSPOT_LOGO_URL = `${import.meta.env.BASE_URL}assets/kloudspot-logo.webp`;
import {
  Activity,
  ArrowLeftRight,
  Home,
  LogOut,
  Menu,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router";
import { useAuth } from "../../contexts/useAuth";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navigationItems = [
  {
    label: "Overview",
    path: "/",
    icon: Home,
    end: true,
  },
  {
    label: "Crowd Entries",
    path: "/crowd-entries",
    icon: ArrowLeftRight,
    end: false,
  },
];

export default function Sidebar({
  collapsed,
  onToggle,
}: SidebarProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  /*
   * Keep the sidebar compact on smaller screens.
   * Desktop users can manually collapse or expand it.
   */
  const sidebarWidth = collapsed
    ? "w-[84px]"
    : "w-[264px] max-md:w-[84px]";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside
      className={`relative isolate flex min-h-screen shrink-0 flex-col overflow-hidden
      bg-[linear-gradient(155deg,#263637_0%,#123F3F_58%,#173B3B_100%)]
      text-white transition-all duration-200
      ${sidebarWidth}`}
      aria-label="Main sidebar"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] opacity-30"
        style={{
          backgroundImage: `
      linear-gradient(145deg, transparent 49.5%, rgba(160,215,205,.35) 50%, transparent 50.5%),
      linear-gradient(35deg, transparent 49.5%, rgba(160,215,205,.25) 50%, transparent 50.5%),
      linear-gradient(90deg, transparent 49.7%, rgba(160,215,205,.16) 50%, transparent 50.3%)
    `,
          backgroundSize: "180px 180px, 220px 220px, 260px 260px",
          backgroundPosition: "center",
        }}
      />
      {/* Branding and sidebar toggle */}
      <div className="flex h-[76px] shrink-0 items-center
        justify-between px-4">

        <div className="flex min-w-0 items-center
          justify-center overflow-hidden">

          {!collapsed ? (
            <>
              {/* Original Kloudspot brand asset */}
              <img
                src={KLOUDSPOT_LOGO_URL}
                alt="Kloudspot"
                className="h-auto w-[130px] object-contain"
              />

              {/* Compact mark for narrow screens */}
              <Activity
                size={23}
                className="shrink-0 md:hidden"
                aria-hidden="true"
              />
            </>
          ) : (
            <Activity size={23} aria-hidden="true" />
          )}
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="rounded-md p-2 text-white/80
            transition hover:bg-white/10"
        >
          <Menu size={21} />
        </button>
      </div>

      {/* Application navigation */}
      <nav
        className="flex-1 space-y-2 px-3 pt-6"
        aria-label="Application navigation"
      >
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              title={item.label}
              aria-label={item.label}
              className={({ isActive }) =>
                `relative flex h-12 items-center gap-3
                rounded-md px-3 text-sm font-medium
                transition-colors
                ${isActive
                  ? "border-l-4 border-white bg-white/25 text-white"
                  : "border-l-4 border-transparent text-white/80 hover:bg-white/10"
                }`
              }
            >
              <Icon size={21} className="shrink-0" />

              {!collapsed && (
                <span className="hidden md:inline">
                  {item.label}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Logout action */}
      <div className="shrink-0 border-t border-white/10 p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex h-10 w-full items-center gap-3
            rounded-md px-2 text-sm text-white/80
            transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={21} className="shrink-0" />

          {!collapsed && (
            <span className="hidden md:inline">
              Logout
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
