/**
 * Thin wrapper around GET /api/owner/dashboard (Step 7).
 * Follows the exact same pattern as services/taskService.js /
 * services/employeeService.js.
 */
import api from "./api";

export function getOwnerDashboard({ search, status, priority, assignedToId, deadlineFrom, deadlineTo } = {}) {
  const params = {};
  if (search) params.search = search;
  if (status) params.status = status;
  if (priority) params.priority = priority;
  if (assignedToId) params.assigned_to_id = assignedToId;
  if (deadlineFrom) params.deadline_from = deadlineFrom;
  if (deadlineTo) params.deadline_to = deadlineTo;
  return api.get("/owner/dashboard", { params }).then((res) => res.data);
}
