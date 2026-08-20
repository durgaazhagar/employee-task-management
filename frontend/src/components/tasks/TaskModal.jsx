/**
 * Shared Create/Edit task form modal (owner only).
 * Follows the same pattern as components/employees/EmployeeModal.jsx.
 */
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { listEmployees } from "../../services/employeeService";
import { createTask, updateTask } from "../../services/taskService";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const PRIORITY_LABELS = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", CRITICAL: "Critical" };

export default function TaskModal({ mode, task, onClose, onSuccess }) {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assignedToId, setAssignedToId] = useState(task?.assignee?.id ?? "");
  const [priority, setPriority] = useState(task?.priority ?? "MEDIUM");
  const [startDate, setStartDate] = useState(task?.start_date ?? "");
  const [deadline, setDeadline] = useState(task?.deadline ?? "");

  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load active employees for the assignee dropdown
  useEffect(() => {
    listEmployees({ isActive: true })
      .then((data) => setEmployees(data))
      .catch(() => setError("Unable to load employees."))
      .finally(() => setLoadingEmployees(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!assignedToId) {
      setError("Please select an employee to assign this task to.");
      return;
    }
    if (startDate && deadline && deadline < startDate) {
      setError("Deadline cannot be earlier than start date.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        description,
        assignedToId: Number(assignedToId),
        priority,
        startDate: startDate || null,
        deadline: deadline || null,
      };
      const result = isEdit
        ? await updateTask(task.id, payload)
        : await createTask(payload);
      onSuccess(result, isEdit ? "Task updated." : "Task created.");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail[0]?.msg || "Please check the form and try again.");
      } else if (typeof detail === "string") {
        setError(detail);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none";
  const labelCls = "mb-1 block text-sm font-medium text-ink-900";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/40 px-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">
            {isEdit ? "Edit task" : "Create task"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-ink-400 hover:text-ink-900"
          >
            <X size={18} />
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Title */}
          <div>
            <label htmlFor="task-title" className={labelCls}>
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="task-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title"
              className={inputCls}
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-desc" className={labelCls}>
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional task description"
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Assign Employee */}
          <div>
            <label htmlFor="task-assignee" className={labelCls}>
              Assign to <span className="text-red-500">*</span>
            </label>
            <select
              id="task-assignee"
              required
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className={inputCls}
              disabled={loadingEmployees}
            >
              <option value="">
                {loadingEmployees ? "Loading employees…" : "Select an employee"}
              </option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.email})
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label htmlFor="task-priority" className={labelCls}>
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className={inputCls}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-start" className={labelCls}>
                Start date
              </label>
              <input
                id="task-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="task-deadline" className={labelCls}>
                Deadline
              </label>
              <input
                id="task-deadline"
                type="date"
                value={deadline}
                min={startDate || undefined}
                onChange={(e) => setDeadline(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || loadingEmployees}
              className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
