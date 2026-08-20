import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ink-50 text-center px-4">
      <p className="text-sm font-medium text-brand-600">404</p>
      <h1 className="mt-2 text-xl font-semibold text-ink-900">Page not found</h1>
      <p className="mt-1 text-sm text-ink-500">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-6 text-sm font-medium text-brand-600 hover:underline">
        Back to login
      </Link>
    </div>
  );
}
