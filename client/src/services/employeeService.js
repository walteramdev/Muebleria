import { API_BASE_URL } from "../config";

const BASE_URL = `${API_BASE_URL}/employees`;

const parseResponse = async (response, fallbackMessage) => {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || data?.error || fallbackMessage);
  }

  return data ?? {};
};

export const getEmployees = async () => {
  const response = await fetch(BASE_URL, {
    credentials: "include",
  });
  return parseResponse(response, "No se pudieron cargar los empleados.");
};

export const createEmployee = async (payload) => {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseResponse(response, "No se pudo crear el legajo de empleado.");
};

export const updateEmployee = async (employeeId, payload) => {
  const response = await fetch(`${BASE_URL}/${employeeId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseResponse(response, "No se pudo actualizar el empleado.");
};

export const changeEmployeeStatus = async (employeeId, action) => {
  const response = await fetch(`${BASE_URL}/${employeeId}/${action}`, {
    method: "PUT",
    credentials: "include",
  });
  return parseResponse(response, "No se pudo cambiar el estado del empleado.");
};

export const deleteEmployee = async (employeeId) => {
  const response = await fetch(`${BASE_URL}/${employeeId}`, {
    method: "DELETE",
    credentials: "include",
  });
  return parseResponse(response, "No se pudo eliminar el empleado.");
};
