import { API_BASE_URL } from "../config";

const BASE_URL = `${API_BASE_URL}/orders`;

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

export const getOrders = async () => {
  const response = await fetch(BASE_URL, {
    credentials: "include",
  });
  return handleResponse(response);
};

export const getOrderById = async (orderId) => {
  const response = await fetch(`${BASE_URL}/${orderId}`, {
    credentials: "include",
  });
  return handleResponse(response);
};

export const updateOrderPayment = async (orderId, status) => {
  const response = await fetch(`${BASE_URL}/${orderId}/payment`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ status }),
  });
  return handleResponse(response);
};

export const createOrder = async ({ paymentMethod, products }) => {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ paymentMethod, products }),
  });
  return handleResponse(response);
};

export const confirmOrder = async (orderId, employeeId) => {
  const response = await fetch(`${BASE_URL}/${orderId}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ employeeId }),
  });
  return handleResponse(response);
};

export const submitTransferReceipt = async (
  orderId,
  { receiptReference = "", receiptUrl = "", receiptPublicId = "" },
) => {
  const response = await fetch(`${BASE_URL}/${orderId}/transfer-receipt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ receiptReference, receiptUrl, receiptPublicId }),
  });
  return handleResponse(response);
};

export const cancelOrder = async (orderId) => {
  const response = await fetch(`${BASE_URL}/${orderId}/cancel`, {
    method: "PATCH",
    credentials: "include",
  });
  return handleResponse(response);
};
