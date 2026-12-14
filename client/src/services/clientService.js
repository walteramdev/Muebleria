import { API_BASE_URL } from "../config";

const parseResponse = async (response, fallbackMessage) => {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || data?.error || fallbackMessage);
  }

  return data;
};

export const registerUser = async ({ username, email, password }) => {
  const response = await fetch(`${API_BASE_URL}/users/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, email, password }),
  });

  return parseResponse(response, "No se pudo completar el registro.");
};

export const loginUser = async ({ email, password }) => {
  const response = await fetch(`${API_BASE_URL}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  return parseResponse(response, "No se pudo iniciar sesión.");
};

export const getMyClientProfile = async () => {
  const response = await fetch(`${API_BASE_URL}/clients/me`, {
    credentials: "include",
  });

  const data = await parseResponse(
    response,
    "No se pudo obtener tu perfil de cliente.",
  );
  return data?.client || null;
};

export const createMyClientProfile = async ({
  nationalId,
  firstName,
  lastName,
  phone,
  address,
  notes = "",
}) => {
  const response = await fetch(`${API_BASE_URL}/clients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      nationalId,
      firstName,
      lastName,
      phone,
      address,
      notes,
    }),
  });

  return parseResponse(response, "No se pudo crear tu perfil de cliente.");
};

export const updateMyClientProfile = async (
  clientId,
  { firstName, lastName, phone, address },
) => {
  const response = await fetch(`${API_BASE_URL}/clients/${clientId}/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      firstName,
      lastName,
      phone,
      address,
    }),
  });

  return parseResponse(response, "No se pudo actualizar tu perfil de cliente.");
};

export const getClients = async () => {
  const response = await fetch(`${API_BASE_URL}/clients`, {
    credentials: "include",
  });
  return parseResponse(response, "No se pudieron cargar los clientes.");
};

export const updateClientAdministrative = async (clientId, payload) => {
  const response = await fetch(
    `${API_BASE_URL}/clients/${clientId}/administrative`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    },
  );
  return parseResponse(
    response,
    "No se pudieron actualizar los datos administrativos del cliente.",
  );
};

export const changeClientStatus = async (clientId, action) => {
  const response = await fetch(`${API_BASE_URL}/clients/${clientId}/${action}`, {
    method: "PUT",
    credentials: "include",
  });
  return parseResponse(response, "No se pudo cambiar el estado del cliente.");
};

export const deleteClient = async (clientId) => {
  const response = await fetch(`${API_BASE_URL}/clients/${clientId}`, {
    method: "DELETE",
    credentials: "include",
  });
  return parseResponse(response, "No se pudo eliminar el cliente.");
};
