import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const THEME_STORAGE_KEY = "taskflow-theme";

/**
 * Login screen. Submits to POST /api/auth/login via AuthContext.login,
 * stores the JWT, then redirects based on the returned user's role.
 */
export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  function handleThemeToggle() {
    const nextTheme = isDark ? "light" : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setIsDark(nextTheme === "dark");
  }

  // Already signed in — don't show the login form again.
  if (isAuthenticated) {
    const from = location.state?.from || (user?.role === "OWNER" ? "/owner" : "/employee");
    return <Navigate to={from} replace />;
  }

  function getLoginErrorMessage(err) {
    const detail = err?.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (err?.code === "ERR_NETWORK" || !err?.response) {
      return "The server is unavailable right now. Start the backend and try again.";
    }

    return "Something went wrong. Please try again.";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const loggedInUser = await login(email, password);
      navigate(loggedInUser.role === "OWNER" ? "/owner" : "/employee", { replace: true });
    } catch (err) {
      console.error("Login failed", err);
      setError(getLoginErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] px-4 relative">
      <button
        type="button"
        onClick={handleThemeToggle}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="absolute top-4 right-4 inline-flex items-center justify-center rounded-full border border-ink-100 bg-[var(--bg-surface)] p-2 text-ink-500 hover:text-ink-900 shadow-sm"
      >
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="h-9 w-9 rounded-md bg-brand-500 flex items-center justify-center font-semibold text-white">
            T
          </div>
          <span className="font-semibold text-ink-900 text-lg tracking-tight">TaskFlow</span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-ink-100 rounded-lg p-6 shadow-sm">
          <h1 className="text-base font-semibold text-ink-900">Sign in</h1>
          <p className="text-sm text-ink-500 mt-1 mb-6">
            Enter your work email and password to continue.
          </p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-ink-900 mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ink-900 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-ink-100 px-3 py-2 pr-10 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-500 hover:text-ink-900"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-md bg-brand-500 text-white text-sm font-medium py-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
