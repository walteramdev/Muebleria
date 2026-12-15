import {
  API_BASE_URL,
  CLOUDINARY_UPLOAD_PRESET,
  CLOUDINARY_UPLOAD_URL,
} from "../config";

const BASE_URL = `${API_BASE_URL}/payments`;
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const handleResponse = async (response, fallbackMessage) => {
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        fallbackMessage ||
        `Error ${response.status}`,
    );
  }

  return data ?? {};
};

export const getBankInfo = async () => {
  const response = await fetch(`${BASE_URL}/bank-info`, {
    credentials: "include",
  });
  const data = await handleResponse(
    response,
    "No se pudieron cargar los datos bancarios.",
  );
  return data?.bankInfo || null;
};

export const createMercadoPagoPreference = async (orderId) => {
  const response = await fetch(`${BASE_URL}/mercadopago/preference`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ orderId }),
  });
  return handleResponse(
    response,
    "No se pudo iniciar el pago con Mercado Pago.",
  );
};

export const syncMercadoPagoPayment = async (orderId) => {
  const response = await fetch(`${BASE_URL}/mercadopago/sync/${orderId}`, {
    method: "POST",
    credentials: "include",
  });
  return handleResponse(
    response,
    "No se pudo verificar el estado del pago con Mercado Pago.",
  );
};

export const uploadTransferReceiptImage = async (file) => {
  if (!file) {
    throw new Error("Seleccioná una imagen de comprobante.");
  }

  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("El comprobante debe ser una imagen (JPG, PNG o WEBP).");
  }

  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error("La imagen del comprobante no puede superar los 5 MB.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const response = await fetch(CLOUDINARY_UPLOAD_URL, {
    method: "POST",
    body: formData,
  });

  const data = await parseJsonSafe(response);
  if (!response.ok || !data?.secure_url) {
    throw new Error(
      data?.error?.message || "No se pudo subir la imagen del comprobante.",
    );
  }

  return {
    url: data.secure_url,
    publicId: data.public_id || "",
  };
};
