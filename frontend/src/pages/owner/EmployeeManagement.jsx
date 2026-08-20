import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Search, UserCheck, UserX } from "lucide-react";
import { listEmployees, updateEmployeeStatus } from "../../services/employeeService";
import EmployeeModal from "../../components/employees/EmployeeModal";
import EmployeeDetailModal from "../../components/employees/EmployeeDetailModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";

const FILTERS = [
  { label: "All", value: undefined },
  { label: "Active", value: true },
  { label: "Inactive", value: false },
];

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState(undefined);

  const [modal, setModal] = useState(null); // { mode: "create" | "edit", employee? }
  const [detailId, setDetailId] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const [toast, setToast] = useState(null); // { message, type }

  // Debounce search input so we don't fire a request per keystroke.
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await listEmployees({
        search: debouncedSearch || undefined,
        isActive: activeFilter,
      });
      setEmployees(data);
    } catch {
      setLoadError("Unable to load employees. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, activeFilter]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleModalSuccess(_employee, message) {
    setModal(null);
    fetchEmployees();
    showToast(message);
  }

  async function confirmStatusChange() {
    if (!statusTarget) return;
    setIsTogglingStatus(true);
    try {
      await updateEmployeeStatus(statusTarget.id, !statusTarget.is_active);
      showToast(`${statusTarget.name} ${statusTarget.is_active ? "deactivated" : "activated"}.`);
      setStatusTarget(null);
      fetchEmployees();
    } catch {
      showToast("Unable to update employee status. Please try again.", "error");
    } finally {
      setIsTogglingStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Employee Management</h2>
          <p className="mt-1 text-sm text-ink-500">Manage employee accounts and access.</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ mode: "create" })}
          className="inline-flex items-center gap-2 self-start rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
        >
          <Plus size={16} />
          Add Employee
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full items-center gap-2 rounded-md border border-ink-100 bg-white px-3 py-2 text-sm sm:w-72">
          <Search size={16} className="text-ink-300" />
          <input
            type="text"
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-sm text-ink-900 placeholder:text-ink-300 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 self-start rounded-md border border-ink-100 bg-white p-1">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => setActiveFilter(f.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                activeFilter === f.value
                  ? "bg-brand-500 text-white"
                  : "text-ink-500 hover:bg-ink-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-ink-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-left text-ink-500">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-ink-500">
                    Loading employees…
                  </td>
                </tr>
              )}

              {!isLoading && loadError && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-red-600">
                    {loadError}
                  </td>
                </tr>
              )}

              {!isLoading && !loadError && employees.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-ink-500">
                    No employees found.
                  </td>
                </tr>
              )}

              {!isLoading &&
                !loadError &&
                employees.map((emp) => (
                  <tr key={emp.id} className="border-b border-ink-100 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink-900">{emp.name}</td>
                    <td className="px-4 py-3 text-ink-500">{emp.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          emp.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-ink-100 text-ink-500"
                        }`}
                      >
                        {emp.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-500">
                      {new Date(emp.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailId(emp.id)}
                          aria-label={`View ${emp.name}`}
                          title="View"
                          className="rounded-md p-1.5 text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ mode: "edit", employee: emp })}
                          aria-label={`Edit ${emp.name}`}
                          title="Edit"
                          className="rounded-md p-1.5 text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusTarget(emp)}
                          aria-label={emp.is_active ? `Deactivate ${emp.name}` : `Activate ${emp.name}`}
                          title={emp.is_active ? "Deactivate" : "Activate"}
                          className={`rounded-md p-1.5 hover:bg-ink-50 ${
                            emp.is_active ? "text-red-600" : "text-green-700"
                          }`}
                        >
                          {emp.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <EmployeeModal
          mode={modal.mode}
          employee={modal.employee}
          onClose={() => setModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {detailId !== null && (
        <EmployeeDetailModal employeeId={detailId} onClose={() => setDetailId(null)} />
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.is_active ? "Deactivate employee?" : "Activate employee?"}
        description={
          statusTarget?.is_active
            ? `Are you sure you want to deactivate ${statusTarget?.name}? They won't be able to sign in until reactivated.`
            : `${statusTarget?.name} will be able to sign in again.`
        }
        confirmLabel={statusTarget?.is_active ? "Deactivate" : "Activate"}
        onConfirm={confirmStatusChange}
        onCancel={() => setStatusTarget(null)}
        isLoading={isTogglingStatus}
      />

      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
    </div>
  );
}
