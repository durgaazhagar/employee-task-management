import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getEmployee } from "../../services/employeeService";

export default function EmployeeDetailModal({ employeeId, onClose }) {
  const [employee, setEmployee] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError("");

    getEmployee(employeeId)
      .then((data) => {
        if (!cancelled) setEmployee(data);
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load employee details. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">Employee details</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-ink-400 hover:text-ink-900"
          >
            <X size={18} />
          </button>
        </div>

        {isLoading && <p className="text-sm text-ink-500">Loading…</p>}
        {!isLoading && error && <p className="text-sm text-red-600">{error}</p>}

        {!isLoading && !error && employee && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-ink-500">Name</p>
              <p className="text-sm font-medium text-ink-900">{employee.name}</p>
            </div>
            <div>
              <p className="text-sm text-ink-500">Email</p>
              <p className="text-sm font-medium text-ink-900">{employee.email}</p>
            </div>
            <div>
              <p className="text-sm text-ink-500">Status</p>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  employee.is_active ? "bg-green-50 text-green-700" : "bg-ink-100 text-ink-500"
                }`}
              >
                {employee.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <div>
              <p className="text-sm text-ink-500">Joined</p>
              <p className="text-sm font-medium text-ink-900">
                {new Date(employee.created_at).toLocaleDateString()}
              </p>
            </div>

            {employee.task_stats && (
              <div className="border-t border-ink-100 pt-4">
                <p className="mb-2 text-sm text-ink-500">Task overview</p>
                <div className="grid grid-cols-2 gap-3">
                  <StatMini label="Total" value={employee.task_stats.total_tasks} />
                  <StatMini label="Completed" value={employee.task_stats.completed_tasks} />
                  <StatMini label="Pending" value={employee.task_stats.pending_tasks} />
                  <StatMini label="Blocked" value={employee.task_stats.blocked_tasks} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatMini({ label, value }) {
  return (
    <div className="rounded-md bg-ink-50 px-3 py-2">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="text-sm font-semibold text-ink-900">{value}</p>
    </div>
  );
}
