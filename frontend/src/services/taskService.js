/**
 * Thin wrapper around the /api/tasks endpoints (Step 5).
 * Follows the exact same pattern as services/employeeService.js.
 */
import api from "./api";

export function listTasks({ search, status, priority, assignedToId } = {}) {
  const params = {};
  if (search) params.search = search;
  if (status) params.status = status;
  if (priority) params.priority = priority;
  if (assignedToId) params.assigned_to_id = assignedToId;
  return api.get("/tasks", { params }).then((res) => res.data);
}

export function getTask(id) {
  return api.get(`/tasks/${id}`).then((res) => res.data);
}

export function createTask({ title, description, assignedToId, priority, startDate, deadline }) {
  return api
    .post("/tasks", {
      title,
      description: description || null,
      assigned_to_id: assignedToId,
      priority,
      start_date: startDate || null,
      deadline: deadline || null,
    })
    .then((res) => res.data);
}

export function updateTask(id, { title, description, assignedToId, priority, startDate, deadline }) {
  const body = {};
  if (title !== undefined) body.title = title;
  if (description !== undefined) body.description = description || null;
  if (assignedToId !== undefined) body.assigned_to_id = assignedToId;
  if (priority !== undefined) body.priority = priority;
  if (startDate !== undefined) body.start_date = startDate || null;
  if (deadline !== undefined) body.deadline = deadline || null;
  return api.put(`/tasks/${id}`, body).then((res) => res.data);
}

export function updateTaskProgress(id, progress) {
  return api.patch(`/tasks/${id}/progress`, { progress }).then((res) => res.data);
}

export function updateTaskStatus(id, status) {
  return api.patch(`/tasks/${id}/status`, { status }).then((res) => res.data);
}
