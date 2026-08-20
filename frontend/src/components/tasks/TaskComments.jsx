/**
 * Comment thread for a task (Step 6): chronological list + add-comment
 * form. Explicitly handles loading / empty / error / submitting states.
 */
import { useEffect, useState } from "react";
import { AlertCircle, Pencil, X, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  getTaskComments,
  createTaskComment,
  updateTaskComment,
} from "../../services/taskActivityService";
import { timeAgo } from "../../utils/time";

const MAX_LENGTH = 3000;

export default function TaskComments({ taskId, onCommentAdded }) {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    setIsLoading(true);
    setLoadError("");
    getTaskComments(taskId)
      .then(setComments)
      .catch(() => setLoadError("Unable to load comments."))
      .finally(() => setIsLoading(false));
  }, [taskId]);

  async function handleAddComment(e) {
    e.preventDefault();
    const content = newComment.trim();
    if (!content) return;

    setSubmitError("");
    setIsSubmitting(true);
    try {
      const created = await createTaskComment(taskId, { content });
      setComments((prev) => [...prev, created]);
      setNewComment("");
      onCommentAdded?.();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setSubmitError(typeof detail === "string" ? detail : "Unable to add comment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function startEdit(comment) {
    setEditingId(comment.id);
    setEditValue(comment.content);
    setEditError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditValue("");
    setEditError("");
  }

  async function saveEdit(commentId) {
    const content = editValue.trim();
    if (!content) {
      setEditError("Comment cannot be blank.");
      return;
    }
    setIsSavingEdit(true);
    setEditError("");
    try {
      const updated = await updateTaskComment(taskId, commentId, { content });
      setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingId(null);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setEditError(typeof detail === "string" ? detail : "Unable to save comment. Please try again.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  const inputCls =
    "w-full resize-none rounded-md border border-ink-100 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none";

  return (
    <div className="space-y-4">
      {isLoading && <p className="py-4 text-center text-sm text-ink-500">Loading comments…</p>}

      {!isLoading && loadError && (
        <div className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle size={14} />
          {loadError}
        </div>
      )}

      {!isLoading && !loadError && comments.length === 0 && (
        <p className="py-2 text-sm text-ink-500">No comments yet.</p>
      )}

      {!isLoading && !loadError && comments.length > 0 && (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const isMine = comment.author?.id === user?.id;
            const isEditing = editingId === comment.id;
            const wasEdited = comment.updated_at && comment.updated_at !== comment.created_at;

            return (
              <li key={comment.id} className="rounded-md border border-ink-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink-900">{comment.author?.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-400">
                      {timeAgo(comment.created_at)}
                      {wasEdited && !isEditing ? " (edited)" : ""}
                    </span>
                    {isMine && !isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(comment)}
                        aria-label="Edit comment"
                        title="Edit comment"
                        className="text-ink-400 hover:text-ink-900"
                      >
                        <Pencil size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {!isEditing ? (
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink-700">{comment.content}</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    <textarea
                      rows={2}
                      maxLength={MAX_LENGTH}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className={inputCls}
                      autoFocus
                    />
                    {editError && <p className="text-xs text-red-600">{editError}</p>}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-700 hover:bg-ink-50"
                      >
                        <X size={13} /> Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(comment.id)}
                        disabled={isSavingEdit}
                        className="inline-flex items-center gap-1 rounded-md bg-brand-500 px-2 py-1 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                      >
                        <Check size={13} /> {isSavingEdit ? "Saving…" : "Save"}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleAddComment} className="space-y-2 border-t border-ink-100 pt-3">
        <textarea
          rows={2}
          maxLength={MAX_LENGTH}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment…"
          className={inputCls}
          disabled={isSubmitting}
        />
        {submitError && <p className="text-xs text-red-600">{submitError}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !newComment.trim()}
            className="rounded-md bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Posting…" : "Add Comment"}
          </button>
        </div>
      </form>
    </div>
  );
}
