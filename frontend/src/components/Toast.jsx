/**
 * Small, dependency-free toast notification. Generic enough to reuse
 * outside employee management once other CRUD screens need one.
 */
export default function Toast({ message, type = "success", onClose }) {
  if (!message) return null;

  const styles = type === "error" ? "bg-red-600" : "bg-ink-900";

  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-md ${styles} px-4 py-3 text-sm text-white shadow-lg`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="text-white/70 hover:text-white"
      >
        ×
      </button>
    </div>
  );
}
