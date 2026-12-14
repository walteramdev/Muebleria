import { API_BASE_URL } from "../config";

const BASE_URL = `${API_BASE_URL}/users`;

const parseResponse = async (response, fallbackMessage) => {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || data?.error || fallbackMessage);
  }

  return data ?? {};
};

export const getUsers = async () => {
  const response = await fetch(BASE_URL, {
    credentials: "include",
  });
  return parseResponse(response, "No se pudieron cargar los usuarios.");
};

export const createUser = async ({ username, email, password, role }) => {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, email, password, role }),
  });
  return parseResponse(response, "No se pudo crear el usuario.");
};

export const updateUser = async (userId, payload) => {
  const response = await fetch(`${BASE_URL}/${userId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseResponse(response, "No se pudo actualizar el usuario.");
};

export const updateUserRole = async (userId, role) => {
  const response = await fetch(`${BASE_URL}/${userId}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ role }),
  });
  return parseResponse(response, "No se pudo actualizar el rol del usuario.");
};

export const deleteUser = async (userId) => {
  const response = await fetch(`${BASE_URL}/${userId}`, {
    method: "DELETE",
    credentials: "include",
  });
  return parseResponse(response, "No se pudo eliminar el usuario.");
};
