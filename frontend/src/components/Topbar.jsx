import { Bell, ChevronDown, LogOut, Moon, Search, Settings, Sun, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const THEME_STORAGE_KEY = "taskflow-theme";

export default function Topbar({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchValue = new URLSearchParams(location.search).get("q") || "";
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!profileMenuRef.current?.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleLogout() {
    setIsProfileOpen(false);
    logout();
    navigate("/", { replace: true });
  }

  function handleProfileAction(path) {
    setIsProfileOpen(false);
    navigate(path);
  }

  function handleSearchChange(event) {
    const nextValue = event.target.value;
    const params = new URLSearchParams(location.search);

    if (nextValue.trim()) {
      params.set("q", nextValue.trim());
    } else {
      params.delete("q");
    }

    const nextQuery = params.toString();
    navigate(`${location.pathname}${nextQuery ? `?${nextQuery}` : ""}`, { replace: false });
  }

  function handleThemeToggle() {
    const nextTheme = isDark ? "light" : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setIsDark(nextTheme === "dark");
  }

  const avatarUrl = user?.profile_photo_data || user?.avatar_url || user?.profile_image;
  const roleLabel = user?.role ? String(user.role).toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Account";

  return (
    <header className="h-16 flex items-center justify-between gap-4 px-6 border-b border-ink-100 bg-[var(--bg-surface)]">
      <h1 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h1>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-ink-50 border border-ink-100 text-ink-500 text-sm w-64">
          <Search size={16} />
          <input
            type="text"
            value={searchValue}
            onChange={handleSearchChange}
            placeholder="Search tasks, people…"
            aria-label="Search dashboard"
            className="w-full bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleThemeToggle}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="p-2 rounded-md text-ink-500 hover:bg-ink-50 hover:text-ink-900 transition-colors"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative p-2 rounded-md text-ink-500 hover:bg-ink-50 hover:text-ink-900 transition-colors"
        >
          <Bell size={18} />
        </button>

        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((isOpen) => !isOpen)}
            aria-label="Open account menu"
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 rounded-md p-1 text-ink-500 hover:bg-ink-50 hover:text-ink-900 transition-colors"
          >
            <span className="h-9 w-9 overflow-hidden rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
              {avatarUrl && !avatarFailed ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" onError={() => setAvatarFailed(true)} />
              ) : (
                <UserRound size={18} aria-hidden="true" />
              )}
            </span>
            <ChevronDown size={15} className={`hidden sm:block transition-transform ${isProfileOpen ? "rotate-180" : ""}`} />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              className="absolute right-0 z-30 mt-2 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-ink-100 bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]"
            >
              <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-4">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                  {avatarUrl && !avatarFailed ? (
                    <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound size={20} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-900">{user?.name || "Account user"}</p>
                  <p className="truncate text-xs text-ink-500">{user?.email || "No email available"}</p>
                </div>
              </div>

              <div className="border-b border-ink-100 px-4 py-3 text-xs text-ink-500">
                <p className="font-medium text-ink-900">Signed-in account</p>
                <p className="mt-1">{roleLabel} · {user?.is_active === false ? "Inactive" : "Active"}</p>
              </div>

              <div className="p-2">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleProfileAction("/settings")}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-ink-700 hover:bg-ink-50 hover:text-ink-900"
                >
                  <UserRound size={16} />
                  View Profile
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleProfileAction("/settings")}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-ink-700 hover:bg-ink-50 hover:text-ink-900"
                >
                  <Settings size={16} />
                  Account Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
