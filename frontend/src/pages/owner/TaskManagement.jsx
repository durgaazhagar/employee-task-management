import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { listTasks } from "../../services/taskService";
import { listEmployees } from "../../services/employeeService";
import TaskModal from "../../components/tasks/TaskModal";
import TaskDetailModal from "../../components/tasks/TaskDetailModal";
import { PriorityBadge, StatusBadge, ProgressBar } from "../../components/tasks/TaskBadges";
import Toast from "../../components/Toast";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "To do", value: "TODO" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Blocked", value: "BLOCKED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Overdue", value: "OVERDUE" },
];

const PRIORITY_OPTIONS = [
  { label: "All priorities", value: "" },
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
  { label: "Critical", value: "CRITICAL" },
];

export default function TaskManagement() {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [employees, setEmployees] = useState([]);

  const [modal, setModal] = useState(null); // { mode: "create" | "edit", task? }
  const [detailId, setDetailId] = useState(null);
  const [toast, setToast] = useState(null);

  // Debounce search
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);

  // Load employees for filter dropdown once
  useEffect(() => {
    listEmployees({ isActive: true })
      .then(setEmployees)
      .catch(() => {}); // non-critical
  }, []);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await listTasks({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        assignedToId: employeeFilter || undefined,
      });
      setTasks(data);
    } catch {
      setLoadError("Unable to load tasks. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, employeeFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleModalSuccess(_task, message) {
    setModal(null);
    fetchTasks();
    showToast(message);
  }

  const selectCls =
    "rounded-md border border-ink-100 bg-white px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Task Management</h2>
          <p className="mt-1 text-sm text-ink-500">Manage and monitor all tasks.</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ mode: "create" })}
          className="inline-flex items-center gap-2 self-start rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
        >
          <Plus size={16} />
          Create Task
        </button>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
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

        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={selectCls}>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)} className={selectCls}>
          <option value="">All employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </select>

        {(statusFilter || priorityFilter || employeeFilter || debouncedSearch) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setPriorityFilter("");
              setEmployeeFilter("");
            }}
            className="text-sm text-ink-500 hover:text-ink-900 underline"
          >
            Clear filters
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
                <th className="px-4 py-3 font-medium">Assigned to</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Progress</th>
                <th className="px-4 py-3 font-medium">Deadline</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-ink-500">
                    Loading tasks…
                  </td>
                </tr>
              )}

              {!isLoading && loadError && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-red-600">
                    {loadError}
                  </td>
                </tr>
              )}

              {!isLoading && !loadError && tasks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-ink-500">
                    No tasks found.
                  </td>
                </tr>
              )}

              {!isLoading && !loadError && tasks.map((task) => (
                <tr key={task.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <span className="font-medium text-ink-900">{task.title}</span>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-ink-400 line-clamp-1">{task.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-500">{task.assignee.name}</td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-4 py-3">
                    <ProgressBar progress={task.progress} />
                  </td>
                  <td className="px-4 py-3 text-ink-500">
                    {task.deadline ?? <span className="text-ink-300">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailId(task.id)}
                        aria-label={`View ${task.title}`}
                        title="View"
                        className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", task })}
                        aria-label={`Edit ${task.title}`}
                        title="Edit"
                        className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {modal && (
        <TaskModal
          mode={modal.mode}
          task={modal.task}
          onClose={() => setModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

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
