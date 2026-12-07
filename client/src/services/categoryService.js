import { API_BASE_URL } from "../config";
const BASE_URL = `${API_BASE_URL}/categories`;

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

export const getCategories = async () => {
  const response = await fetch(BASE_URL);
  return await handleResponse(response);
};

export const createCategory = async (categoryData) => {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(categoryData),
    credentials: "include",
  });
  return await handleResponse(response);
};

export const updateCategory = async (id, categoryData) => {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(categoryData),
    credentials: "include",
  });
  return await handleResponse(response);
};

export const deleteCategory = async (id) => {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  return await handleResponse(response);
};
