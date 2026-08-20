/**
 * Modal for an employee to report they're blocked on a task (Step 6).
 * On success the task's status becomes BLOCKED — the caller is
 * responsible for refreshing task state / activity feed and any toast.
 */
import { useState } from "react";
import { X } from "lucide-react";
import { reportTaskBlocker } from "../../services/taskActivityService";

const MAX_LENGTH = 2000;

export default function ReportBlockerModal({ taskId, onClose, onSuccess }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Please describe what's blocking you.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const updatedTask = await reportTaskBlocker(taskId, { reason: trimmed });
      onSuccess(updatedTask);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Unable to report blocker. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">Report Blocker</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ink-400 hover:text-ink-900">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="blocker-reason" className="mb-1 block text-sm font-medium text-ink-900">
              Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              id="blocker-reason"
              rows={4}
              required
              maxLength={MAX_LENGTH}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What's blocking you on this task?"
              className="w-full resize-none rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none"
            />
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
              disabled={isSubmitting}
              className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Submitting…" : "Submit Blocker"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
