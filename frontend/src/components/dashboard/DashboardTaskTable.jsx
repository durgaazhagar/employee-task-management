import { Eye } from "lucide-react";
import { PriorityBadge, StatusBadge } from "../tasks/TaskBadges";

/**
 * Shared table shape for Recent Tasks (Part F), Overdue Tasks (Part G), and
 * Blocked Tasks (Part H). Viewing a task opens the existing TaskDetailModal
 * (via onView) rather than duplicating Task Management's UI.
 */
export default function DashboardTaskTable({
  title,
  description,
  tasks,
  isLoading,
  emptyMessage,
  showBlockerReason = false,
  deadlineColumnLabel = "Deadline",
  onView,
}) {
  const colSpan = showBlockerReason ? 6 : 5;

  return (
    <div className="overflow-hidden rounded-lg border border-ink-100 bg-white">
      <div className="border-b border-ink-100 px-5 py-4">
        <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-left text-ink-500">
              <th className="px-4 py-3 font-medium">Task</th>
              <th className="px-4 py-3 font-medium">Assigned to</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">{deadlineColumnLabel}</th>
              {showBlockerReason && <th className="px-4 py-3 font-medium">Blocker</th>}
              <th className="px-4 py-3 text-right font-medium">View</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={colSpan + 1} className="px-4 py-8 text-center text-ink-500">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && tasks.length === 0 && (
              <tr>
                <td colSpan={colSpan + 1} className="px-4 py-8 text-center text-ink-500">
                  {emptyMessage}
                </td>
              </tr>
            )}
            {!isLoading &&
              tasks.map((task) => (
                <tr key={task.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3 font-medium text-ink-900">{task.title}</td>
                  <td className="px-4 py-3 text-ink-500">{task.assignee_name}</td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-4 py-3 text-ink-500">
                    {task.deadline ?? <span className="text-ink-300">—</span>}
                  </td>
                  {showBlockerReason && (
                    <td className="px-4 py-3 max-w-xs truncate text-ink-500" title={task.blocker_reason || ""}>
                      {task.blocker_reason || <span className="text-ink-300">—</span>}
                    </td>
                  )}
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onView(task.id)}
                      aria-label={`View ${task.title}`}
                      title="View"
                      className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
