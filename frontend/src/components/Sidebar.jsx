import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListChecks,
  Users,
  CalendarClock,
  Repeat2,
  Bell,
  BarChart3,
  Settings,
} from "lucide-react";

const ownerLinks = [
  { to: "/owner", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/owner/employees", label: "Employees", icon: Users },
  { to: "/owner/tasks", label: "Tasks", icon: ListChecks },
  { to: "/owner/leaves", label: "Leave requests", icon: CalendarClock },
  { to: "/owner/reassignments", label: "Reassignments", icon: Repeat2 },
  { to: "/owner/notifications", label: "Notifications", icon: Bell },
  { to: "/owner/reports", label: "Reports", icon: BarChart3 },
];

const employeeLinks = [
  { to: "/employee", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/employee/tasks", label: "My tasks", icon: ListChecks },
  { to: "/employee/leaves", label: "Leave", icon: CalendarClock },
  { to: "/employee/notifications", label: "Notifications", icon: Bell },
];

/**
 * Sidebar renders a different link set depending on `role`.
 * `role` will come from AuthContext once login is implemented; for now the
 * layout that mounts this component passes it in directly.
 */
export default function Sidebar({ role = "OWNER" }) {
  const links = role === "OWNER" ? ownerLinks : employeeLinks;

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 min-h-screen border-r border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
      <div className="h-16 flex items-center gap-2 px-6 border-b border-[var(--border-color)]">
        <div className="h-8 w-8 rounded-md bg-brand-500 flex items-center justify-center font-semibold text-white">
          T
        </div>
        <span className="font-semibold tracking-tight text-[var(--text-primary)]">TaskFlow</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-brand-500 text-white"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`
            }
          >
            <Icon size={18} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-[var(--border-color)]">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive
                ? "bg-brand-500 text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`
          }
        >
          <Settings size={18} strokeWidth={2} />
          Settings
        </NavLink>
      </div>
    </aside>
  );
}
