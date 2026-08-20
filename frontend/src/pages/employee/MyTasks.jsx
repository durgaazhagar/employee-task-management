import { useCallback, useEffect, useState } from "react";
import { Eye, Search } from "lucide-react";
import { listTasks, updateTaskProgress, updateTaskStatus } from "../../services/taskService";
import TaskDetailModal from "../../components/tasks/TaskDetailModal";
import { PriorityBadge, StatusBadge, ProgressBar } from "../../components/tasks/TaskBadges";
import Toast from "../../components/Toast";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "To do", value: "TODO" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Blocked", value: "BLOCKED" },
  { label: "Completed", value: "COMPLETED" },
];

// Statuses an employee can manually select (OVERDUE is system-set)
const UPDATABLE_STATUSES = [
  { label: "To do", value: "TODO" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Blocked", value: "BLOCKED" },
  { label: "Completed", value: "COMPLETED" },
];

const PROGRESS_STEPS = [0, 25, 50, 75, 100];

export default function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [detailId, setDetailId] = useState(null);
  const [toast, setToast] = useState(null);
  // Track which task is being updated inline: { taskId, field }
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await listTasks({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
      });
      setTasks(data);
    } catch {
      setLoadError("Unable to load tasks. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleProgressChange(task, progress) {
    setUpdating({ taskId: task.id, field: "progress" });
    try {
      const updated = await updateTaskProgress(task.id, Number(progress));
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast("Progress updated.");
    } catch {
      showToast("Unable to update progress. Please try again.", "error");
    } finally {
      setUpdating(null);
    }
  }

  async function handleStatusChange(task, status) {
    setUpdating({ taskId: task.id, field: "status" });
    try {
      const updated = await updateTaskStatus(task.id, status);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast("Status updated.");
    } catch (err) {
      const detail = err.response?.data?.detail;
      showToast(typeof detail === "string" ? detail : "Unable to update status.", "error");
    } finally {
      setUpdating(null);
    }
  }

  const selectCls =
    "rounded-md border border-ink-100 bg-white px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-ink-900">My Tasks</h2>
        <p className="mt-1 text-sm text-ink-500">
          View and update progress on your assigned tasks.
        </p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 rounded-md border border-ink-100 bg-white px-3 py-2 text-sm sm:w-64">
          <Search size={16} className="text-ink-300 shrink-0" />
          <input
            type="text"
            placeholder="Search tasks…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-sm text-ink-900 placeholder:text-ink-300 focus:outline-none"
          />
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCls}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        {(statusFilter || debouncedSearch) && (
          <button
            type="button"
            onClick={() => { setSearch(""); setStatusFilter(""); }}
            className="text-sm text-ink-500 hover:text-ink-900 underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-ink-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-left text-ink-500">
                <th className="px-4 py-3 font-medium">Task</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Progress</th>
                <th className="px-4 py-3 font-medium">Deadline</th>
                <th className="px-4 py-3 text-right font-medium">View</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-ink-500">
                    Loading tasks…
                  </td>
                </tr>
              )}

              {!isLoading && loadError && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-red-600">
                    {loadError}
                  </td>
                </tr>
              )}

              {!isLoading && !loadError && tasks.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-ink-500">
                    No tasks found.
                  </td>
                </tr>
              )}

              {!isLoading && !loadError && tasks.map((task) => {
                const isUpdatingStatus = updating?.taskId === task.id && updating?.field === "status";
                const isUpdatingProgress = updating?.taskId === task.id && updating?.field === "progress";

                return (
                  <tr key={task.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                    <td className="px-4 py-3">
                      <span className="font-medium text-ink-900">{task.title}</span>
                      {task.description && (
                        <p className="mt-0.5 text-xs text-ink-400 line-clamp-1">{task.description}</p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <PriorityBadge priority={task.priority} />
                    </td>

                    {/* Inline status update */}
                    <td className="px-4 py-3">
                      {task.status === "OVERDUE" ? (
                        <StatusBadge status={task.status} />
                      ) : (
                        <select
                          value={task.status}
                          disabled={isUpdatingStatus}
                          onChange={(e) => handleStatusChange(task, e.target.value)}
                          className="rounded-md border border-ink-100 bg-white px-2 py-1 text-xs text-ink-900 focus:border-brand-500 focus:outline-none disabled:opacity-50"
                        >
                          {UPDATABLE_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* Inline progress update */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        <ProgressBar progress={task.progress} />
                        <select
                          value={task.progress}
                          disabled={isUpdatingProgress}
                          onChange={(e) => handleProgressChange(task, e.target.value)}
                          className="rounded-md border border-ink-100 bg-white px-2 py-1 text-xs text-ink-900 focus:border-brand-500 focus:outline-none disabled:opacity-50 w-20"
                        >
                          {PROGRESS_STEPS.map((p) => (
                            <option key={p} value={p}>{p}%</option>
                          ))}
                        </select>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-ink-500">
                      {task.deadline ?? <span className="text-ink-300">—</span>}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setDetailId(task.id)}
                          aria-label={`View ${task.title}`}
                          title="View details"
                          className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {detailId !== null && (
        <TaskDetailModal
          taskId={detailId}
          onClose={() => setDetailId(null)}
          onTaskUpdated={(updated) =>
            setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
          }
        />
      )}

      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
    </div>
  );
}
