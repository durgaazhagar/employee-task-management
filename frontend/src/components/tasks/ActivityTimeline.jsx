/**
 * Chronological activity feed for a task (Step 6).
 * Fetches GET /tasks/{id}/activities and renders each entry as an
 * icon + actor + action + relevant details + relative timestamp.
 */
import { useEffect, useState } from "react";
import {
  PlusCircle,
  UserPlus,
  Eye,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  MessageSquare,
  CheckCircle2,
  ArrowLeftRight,
  AlertCircle,
} from "lucide-react";
import { getTaskActivities } from "../../services/taskActivityService";
import { STATUS_LABELS } from "../../utils/constants";
import { timeAgo } from "../../utils/time";

const ACTIVITY_ICONS = {
  TASK_CREATED: PlusCircle,
  TASK_ASSIGNED: UserPlus,
  TASK_VIEWED: Eye,
  PROGRESS_UPDATED: TrendingUp,
  STATUS_CHANGED: RefreshCw,
  BLOCKER_REPORTED: AlertTriangle,
  COMMENT_ADDED: MessageSquare,
  TASK_COMPLETED: CheckCircle2,
  TASK_REASSIGNED: ArrowLeftRight,
};

function describeActivity(activity) {
  const actor = activity.user?.name ?? "Someone";
  const meta = activity.metadata || {};

  switch (activity.activity_type) {
    case "TASK_CREATED":
      return `${actor} created this task`;
    case "TASK_ASSIGNED":
      return `${actor} reassigned this task`;
    case "TASK_VIEWED":
      return `${actor} viewed this task`;
    case "PROGRESS_UPDATED":
      return `${actor} updated progress from ${meta.old_progress ?? "?"}% to ${meta.new_progress ?? "?"}%`;
    case "STATUS_CHANGED":
      return `${actor} changed status from ${STATUS_LABELS[meta.old_status] ?? meta.old_status} to ${STATUS_LABELS[meta.new_status] ?? meta.new_status}`;
    case "BLOCKER_REPORTED":
      return `${actor} reported a blocker`;
    case "COMMENT_ADDED":
      return `${actor} added a comment`;
    case "TASK_COMPLETED":
      return `${actor} completed this task`;
    default:
      return `${actor} performed an action`;
  }
}

export default function ActivityTimeline({ taskId, refreshKey }) {
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setIsLoading(true);
    setError("");
    getTaskActivities(taskId)
      .then(setActivities)
      .catch(() => setError("Unable to load activity history."))
      .finally(() => setIsLoading(false));
  }, [taskId, refreshKey]);

  if (isLoading) {
    return <p className="py-4 text-center text-sm text-ink-500">Loading activity…</p>;
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        <AlertCircle size={14} />
        {error}
      </div>
    );
  }

  if (activities.length === 0) {
    return <p className="py-4 text-center text-sm text-ink-500">No activity yet.</p>;
  }

  return (
    <ol className="space-y-3">
      {activities.map((activity) => {
        const Icon = ACTIVITY_ICONS[activity.activity_type] ?? RefreshCw;
        return (
          <li key={activity.id} className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-50 text-ink-500">
              <Icon size={14} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-900">{describeActivity(activity)}</p>
              {activity.activity_type === "BLOCKER_REPORTED" && activity.metadata?.reason && (
                <p className="mt-0.5 text-xs italic text-ink-500">&ldquo;{activity.metadata.reason}&rdquo;</p>
              )}
              <p className="mt-0.5 text-xs text-ink-400">{timeAgo(activity.created_at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
