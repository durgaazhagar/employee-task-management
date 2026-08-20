import api from "./api";

// Thin wrapper around the /api/employees endpoints (Step 4), matching the
// plain-axios pattern already used by services/api.js.

export function listEmployees({ search, isActive } = {}) {
  const params = {};
  if (search) params.search = search;
  if (isActive !== undefined && isActive !== null) params.is_active = isActive;
  return api.get("/employees", { params }).then((res) => res.data);
}

export function getEmployee(id) {
  return api.get(`/employees/${id}`).then((res) => res.data);
}

export function createEmployee({ name, email, password }) {
  return api.post("/employees", { name, email, password }).then((res) => res.data);
}

export function updateEmployee(id, { name, email }) {
  return api.put(`/employees/${id}`, { name, email }).then((res) => res.data);
}

export function updateEmployeeStatus(id, isActive) {
  return api.patch(`/employees/${id}/status`, { is_active: isActive }).then((res) => res.data);
}
