/**
 * Read-only task detail modal.
 * Shows all task fields. Employee sees this for their own tasks.
 */
import { useEffect, useState } from "react";
import { X, User, Calendar, AlertCircle, AlertTriangle } from "lucide-react";
import { getTask } from "../../services/taskService";
import { PriorityBadge, StatusBadge, ProgressBar } from "./TaskBadges";
import ActivityTimeline from "./ActivityTimeline";
import TaskComments from "./TaskComments";
import ReportBlockerModal from "./ReportBlockerModal";
import Toast from "../Toast";
import { useAuth } from "../../context/AuthContext";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-500 uppercase tracking-wide">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900">{children ?? <span className="text-ink-300">—</span>}</dd>
    </div>
  );
}

export default function TaskDetailModal({ taskId, onClose, onTaskUpdated }) {
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Bumped whenever an action (comment added, blocker reported) should
  // make the activity timeline re-fetch.
  const [activityRefreshKey, setActivityRefreshKey] = useState(0);
  const [isBlockerModalOpen, setIsBlockerModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setIsLoading(true);
    getTask(taskId)
      .then(setTask)
      .catch((err) => {
        if (err.response?.status === 403) {
          setError("You do not have permission to view this task.");
        } else if (err.response?.status === 404) {
          setError("Task not found.");
        } else {
          setError("Unable to load task. Please try again.");
        }
      })
      .finally(() => setIsLoading(false));
  }, [taskId]);

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleBlockerReported(updatedTask) {
    setTask(updatedTask);
    setIsBlockerModalOpen(false);
    setActivityRefreshKey((k) => k + 1);
    showToast("Blocker reported. Task marked as blocked.");
    onTaskUpdated?.(updatedTask);
  }

  const canReportBlocker =
    task && user?.role === "EMPLOYEE" && task.assignee?.id === user.id;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/40 px-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">Task details</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ink-400 hover:text-ink-900">
            <X size={18} />
          </button>
        </div>

        {isLoading && (
          <p className="py-8 text-center text-sm text-ink-500">Loading task…</p>
        )}

        {!isLoading && error && (
          <div className="flex items-center gap-2 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {!isLoading && task && (
          <dl className="space-y-5">
            <Field label="Title">
              <span className="font-medium">{task.title}</span>
            </Field>

            {task.description && (
              <Field label="Description">
                <span className="whitespace-pre-wrap">{task.description}</span>
              </Field>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Field label="Priority">
                <PriorityBadge priority={task.priority} />
              </Field>
              <Field label="Status">
                <StatusBadge status={task.status} />
              </Field>
            </div>

            <Field label="Progress">
              <ProgressBar progress={task.progress} />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Assigned to">
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-ink-300" />
                  {task.assignee.name}
                </span>
              </Field>
              <Field label="Created by">
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-ink-300" />
                  {task.creator.name}
                </span>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Start date">
                {task.start_date ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} className="text-ink-300" />
                    {task.start_date}
                  </span>
                ) : null}
              </Field>
              <Field label="Deadline">
                {task.deadline ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} className="text-ink-300" />
                    {task.deadline}
                  </span>
                ) : null}
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-ink-100 pt-4">
              <Field label="Created">
                {new Date(task.created_at).toLocaleDateString()}
              </Field>
              <Field label="Last updated">
                {new Date(task.updated_at).toLocaleDateString()}
              </Field>
            </div>
          </dl>
        )}

        {!isLoading && task && (
          <>
            {/* Blocker */}
            {canReportBlocker && (
              <div className="mt-6 border-t border-ink-100 pt-5">
                <h3 className="mb-2 text-sm font-semibold text-ink-900">Blocker</h3>
                {task.status === "BLOCKED" ? (
                  <p className="flex items-center gap-2 text-sm text-amber-700">
                    <AlertTriangle size={14} />
                    This task is currently marked as blocked.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsBlockerModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
                  >
                    <AlertTriangle size={14} />
                    Report Blocker
                  </button>
                )}
              </div>
            )}

            {/* Activity History */}
            <div className="mt-6 border-t border-ink-100 pt-5">
              <h3 className="mb-3 text-sm font-semibold text-ink-900">Activity History</h3>
              <ActivityTimeline taskId={taskId} refreshKey={activityRefreshKey} />
            </div>

            {/* Comments */}
            <div className="mt-6 border-t border-ink-100 pt-5">
              <h3 className="mb-3 text-sm font-semibold text-ink-900">Comments</h3>
              <TaskComments
                taskId={taskId}
                onCommentAdded={() => setActivityRefreshKey((k) => k + 1)}
              />
            </div>
          </>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
          >
            Close
          </button>
        </div>
      </div>

      {isBlockerModalOpen && (
        <ReportBlockerModal
          taskId={taskId}
          onClose={() => setIsBlockerModalOpen(false)}
          onSuccess={handleBlockerReported}
        />
      )}

      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
    </div>
  );
}
