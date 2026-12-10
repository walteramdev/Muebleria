import { API_BASE_URL } from "../config";

const BASE_URL = `${API_BASE_URL}/sales`;

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const handleResponse = async (response) => {
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        `Error ${response.status}: ${response.statusText || "Error en la petición"}`,
    );
  }

  return data ?? {};
};

export const getSales = async () => {
  const response = await fetch(BASE_URL, {
    credentials: "include",
  });
  return handleResponse(response);
};

export const getSaleById = async (saleId) => {
  const response = await fetch(`${BASE_URL}/${saleId}`, {
    credentials: "include",
  });
  return handleResponse(response);
};
