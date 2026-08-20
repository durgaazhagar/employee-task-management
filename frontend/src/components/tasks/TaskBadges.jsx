/**
 * Re-usable priority and status badges.
 * Uses CSS variables already defined in index.css so colours stay consistent
 * with the existing design system.
 */

const PRIORITY_STYLES = {
  LOW: "bg-green-50 text-green-700",
  MEDIUM: "bg-yellow-50 text-yellow-700",
  HIGH: "bg-orange-50 text-orange-700",
  CRITICAL: "bg-red-50 text-red-700",
};

const PRIORITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

const STATUS_STYLES = {
  TODO: "bg-ink-100 text-ink-500",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  BLOCKED: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-green-50 text-green-700",
  OVERDUE: "bg-red-50 text-red-700",
};

const STATUS_LABELS = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
  OVERDUE: "Overdue",
};

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] ?? "bg-ink-100 text-ink-500";
  const label = PRIORITY_LABELS[priority] ?? priority;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? "bg-ink-100 text-ink-500";
  const label = STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}

export function ProgressBar({ progress }) {
  const pct = Math.max(0, Math.min(100, progress));
  const color =
    pct === 100
      ? "bg-green-500"
      : pct >= 75
      ? "bg-brand-500"
      : pct >= 40
      ? "bg-yellow-500"
      : "bg-ink-300";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-ink-500">{pct}%</span>
    </div>
  );
}
