import { useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { createEmployee, updateEmployee } from "../../services/employeeService";

/**
 * Shared Add/Edit employee form. `mode="create"` shows password +
 * confirm-password fields and POSTs; `mode="edit"` only shows name/email
 * and PUTs — password changes are out of scope for this step.
 */
export default function EmployeeModal({ mode, employee, onClose, onSuccess }) {
  const isEdit = mode === "edit";

  const [name, setName] = useState(employee?.name ?? "");
  const [email, setEmail] = useState(employee?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!isEdit) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const result = isEdit
        ? await updateEmployee(employee.id, { name, email })
        : await createEmployee({ name, email, password });
      onSuccess(result, isEdit ? "Employee updated." : "Employee created.");
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (status === 409) {
        setError("An account with this email already exists.");
      } else if (Array.isArray(detail)) {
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

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">
            {isEdit ? "Edit employee" : "Add employee"}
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
          <div>
            <label htmlFor="emp-name" className="mb-1 block text-sm font-medium text-ink-900">
              Name
            </label>
            <input
              id="emp-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 focus:border-brand-500"
            />
          </div>

          <div>
            <label htmlFor="emp-email" className="mb-1 block text-sm font-medium text-ink-900">
              Email
            </label>
            <input
              id="emp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 focus:border-brand-500"
            />
          </div>

          {!isEdit && (
            <>
              <div>
                <label
                  htmlFor="emp-password"
                  className="mb-1 block text-sm font-medium text-ink-900"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="emp-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-ink-100 px-3 py-2 pr-10 text-sm text-ink-900 focus:border-brand-500"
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

              <div>
                <label
                  htmlFor="emp-confirm-password"
                  className="mb-1 block text-sm font-medium text-ink-900"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="emp-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-md border border-ink-100 px-3 py-2 pr-10 text-sm text-ink-900 focus:border-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
                    title={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-500 hover:text-ink-900"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </>
          )}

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
              disabled={isSubmitting}
              className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Create employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
