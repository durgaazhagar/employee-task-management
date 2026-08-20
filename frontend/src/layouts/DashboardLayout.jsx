import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

/**
 * Wraps every authenticated page in the sidebar + topbar shell.
 * `role` picks which nav links show; `title` labels the current page.
 * Both are passed by the route element for now — once auth exists, role
 * will come from useAuth() instead.
 */
export default function DashboardLayout({ role, title }) {
  return (
    <div className="min-h-screen flex bg-[var(--bg-page)]">
      <Sidebar role={role} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={title} />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
