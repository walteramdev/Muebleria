import { API_BASE_URL } from "../config";

const BASE_URL = `${API_BASE_URL}/cash-registers`;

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

export const getOpenCashRegister = async () => {
  const response = await fetch(`${BASE_URL}/open`, {
    credentials: "include",
  });
  return handleResponse(response);
};

export const getCashRegisters = async () => {
  const response = await fetch(BASE_URL, {
    credentials: "include",
  });
  return handleResponse(response);
};

export const openCashRegister = async (openingAmount) => {
  const response = await fetch(`${BASE_URL}/open`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ openingAmount }),
  });
  return handleResponse(response);
};

export const addCashExpense = async ({ amount, method, reference }) => {
  const response = await fetch(`${BASE_URL}/expense`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ amount, method, reference }),
  });
  return handleResponse(response);
};

export const closeCashRegister = async (closingAmount) => {
  const response = await fetch(`${BASE_URL}/close`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ closingAmount }),
  });
  return handleResponse(response);
};
