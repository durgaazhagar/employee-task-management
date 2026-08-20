/**
 * Thin wrapper around the Step 6 task sub-resource endpoints:
 * activities, comments, and blocker reporting.
 * Follows the exact same pattern as services/taskService.js — uses the
 * same shared Axios client (./api), no duplicate config.
 */
import api from "./api";

export function getTaskActivities(taskId) {
  return api.get(`/tasks/${taskId}/activities`).then((res) => res.data);
}

export function getTaskComments(taskId) {
  return api.get(`/tasks/${taskId}/comments`).then((res) => res.data);
}

export function createTaskComment(taskId, { content }) {
  return api.post(`/tasks/${taskId}/comments`, { content }).then((res) => res.data);
}

export function updateTaskComment(taskId, commentId, { content }) {
  return api.put(`/tasks/${taskId}/comments/${commentId}`, { content }).then((res) => res.data);
}

export function reportTaskBlocker(taskId, { reason }) {
  return api.post(`/tasks/${taskId}/blocker`, { reason }).then((res) => res.data);
}
