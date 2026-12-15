const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Client = require("../models/Client");

const MP_API_BASE = "https://api.mercadopago.com";
const DEFAULT_WEBHOOK_TOLERANCE_SEC = 300;
const MP_METHODS = ["card", "online"];

const trimTrailingSlash = (value) =>
  typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";

const toCents = (value) => Math.round(Number(value) * 100);

const getBankTransferInfo = () => {
  const bankName = (process.env.BANK_NAME || "").trim();
  const accountHolder = (process.env.BANK_ACCOUNT_HOLDER || "").trim();
  const alias = (process.env.BANK_ALIAS || "").trim();
  const cbu = (process.env.BANK_CBU || "").trim();
  const cuit = (process.env.BANK_CUIT || "").trim();
  const whatsappNumber = (
    process.env.WHATSAPP_NUMBER || "5493804660709"
  ).trim();

  return {
    configured: Boolean(alias || cbu),
    bankName,
    accountHolder,
    alias,
    cbu,
    cuit,
    whatsappNumber,
  };
};

const parseXSignatureHeader = (headerValue) => {
  if (typeof headerValue !== "string" || headerValue.trim() === "") {
    return { ts: null, v1: null };
  }

  const parts = headerValue.split(",");
  let ts = null;
  let v1 = null;

  for (const part of parts) {
    const [rawKey, rawVal] = part.split("=");
    if (!rawKey || !rawVal) continue;
    const key = rawKey.trim().toLowerCase();
    const val = rawVal.trim();
    if (key === "ts") ts = val;
    if (key === "v1") v1 = val.toLowerCase();
  }

  return { ts, v1 };
};

const verifyMercadoPagoWebhookSignature = ({
  xSignature,
  xRequestId,
  dataId,
  secret,
  nowMs = Date.now(),
  toleranceSec = DEFAULT_WEBHOOK_TOLERANCE_SEC,
}) => {
  if (typeof secret !== "string" || secret.trim() === "") {
    return { valid: false, reason: "missing_secret" };
  }

  const { ts, v1 } = parseXSignatureHeader(xSignature);
  if (!ts || !v1 || !/^[a-f0-9]{64}$/.test(v1)) {
    return { valid: false, reason: "malformed_signature" };
  }

  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    return { valid: false, reason: "invalid_timestamp" };
  }

  const tsMs = tsNum > 1e12 ? tsNum : tsNum * 1000;
  if (Math.abs(nowMs - tsMs) > toleranceSec * 1000) {
    return { valid: false, reason: "expired_timestamp" };
  }

  let manifest = "";
  if (dataId !== undefined && dataId !== null && String(dataId).trim() !== "") {
    manifest += `id:${String(dataId).trim().toLowerCase()};`;
  }
  if (typeof xRequestId === "string" && xRequestId.trim() !== "") {
    manifest += `request-id:${xRequestId.trim()};`;
  }
  manifest += `ts:${ts};`;

  const expectedHex = crypto
    .createHmac("sha256", secret.trim())
    .update(manifest)
    .digest("hex");

  const providedBuf = Buffer.from(v1, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, reason: "signature_mismatch" };
  }

  return { valid: true };
};

const getMercadoPagoAccessToken = () => {
  const token = (process.env.MP_ACCESS_TOKEN || "").trim();
  if (!token) {
    const error = new Error(
      "El pago online con Mercado Pago aún no está configurado en el servidor.",
    );
    error.status = 503;
    throw error;
  }
  return token;
};

const createMercadoPagoPreference = async ({
  orderId,
  userId,
  fetchImpl = fetch,
}) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    const error = new Error("ID de pedido inválido.");
    error.status = 400;
    throw error;
  }

  const clientDoc = await Client.findOne({
    user: userId,
    isDeleted: false,
    status: "active",
  });

  if (!clientDoc) {
    const error = new Error(
      "No se encontró un perfil de cliente activo para este usuario.",
    );
    error.status = 403;
    throw error;
  }

  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Pedido no encontrado.");
    error.status = 404;
    throw error;
  }

  if (String(order.client) !== String(clientDoc._id)) {
    const error = new Error("No tenés permisos para pagar este pedido.");
    error.status = 403;
    throw error;
  }

  if (order.status !== "pending") {
    const error = new Error("Solo se pueden pagar pedidos en estado pendiente.");
    error.status = 400;
    throw error;
  }

  if (!MP_METHODS.includes(order.payment?.method)) {
    const error = new Error(
      "Este pedido no utiliza un método de pago habilitado para Mercado Pago.",
    );
    error.status = 400;
    throw error;
  }

  if (order.payment?.status === "paid") {
    const error = new Error("Este pedido ya figura como pagado.");
    error.status = 400;
    throw error;
  }

  const accessToken = getMercadoPagoAccessToken();
  const frontendUrl =
    trimTrailingSlash(process.env.FRONTEND_URL) || "http://localhost:5173";
  const backendPublicUrl = trimTrailingSlash(process.env.BACKEND_PUBLIC_URL);

  const items =
    Number(order.totalDiscount || 0) === 0 &&
    Array.isArray(order.products) &&
    order.products.length > 0
      ? order.products.map((item) => ({
          id: String(item.product),
          title: item.name,
          quantity: Number(item.quantity),
          currency_id: "ARS",
          unit_price: Number(Number(item.price).toFixed(2)),
        }))
      : [
          {
            id: String(order._id),
            title: `Pedido ${order.orderNumber} — Chenille`,
            quantity: 1,
            currency_id: "ARS",
            unit_price: Number(Number(order.total).toFixed(2)),
          },
        ];

  const preferencePayload = {
    items,
    external_reference: String(order._id),
    statement_descriptor: "CHENILLE",
    back_urls: {
      success: `${frontendUrl}/mi-cuenta?tab=pedidos&payment_return=success&orderId=${order._id}`,
      pending: `${frontendUrl}/mi-cuenta?tab=pedidos&payment_return=pending&orderId=${order._id}`,
      failure: `${frontendUrl}/mi-cuenta?tab=pedidos&payment_return=failure&orderId=${order._id}`,
    },
  };

  if (frontendUrl.startsWith("https://")) {
    preferencePayload.auto_return = "approved";
  }

  if (backendPublicUrl.startsWith("https://")) {
    preferencePayload.notification_url = `${backendPublicUrl}/api/payments/mercadopago/webhook`;
  }

  const response = await fetchImpl(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      "X-Idempotency-Key": `pref-${order._id}-${Date.now()}`,
    },
    body: JSON.stringify(preferencePayload),
  });

  const mpData = await response.json().catch(() => null);

  if (!response.ok || !mpData?.id) {
    const error = new Error(
      mpData?.message ||
        "No se pudo iniciar el checkout con Mercado Pago. Intentá nuevamente.",
    );
    error.status = 502;
    throw error;
  }

  const useSandbox =
    process.env.MP_USE_SANDBOX === "true" || accessToken.startsWith("TEST-");
  const initPoint = useSandbox
    ? mpData.sandbox_init_point || mpData.init_point
    : mpData.init_point;

  if (!initPoint) {
    const error = new Error(
      "Mercado Pago no devolvió una URL de checkout válida.",
    );
    error.status = 502;
    throw error;
  }

  order.payment.provider = "mercadopago";
  order.payment.preferenceId = String(mpData.id);
  await order.save();

  return {
    preferenceId: String(mpData.id),
    initPoint,
    sandbox: useSandbox,
  };
};

const applyMercadoPagoPaymentToOrder = async (mpPayment) => {
  if (!mpPayment || typeof mpPayment !== "object") {
    return { updated: false, reason: "invalid_payment_payload" };
  }

  const externalRef = String(mpPayment.external_reference || "").trim();
  if (!mongoose.Types.ObjectId.isValid(externalRef)) {
    return { updated: false, reason: "invalid_external_reference" };
  }

  const order = await Order.findById(externalRef);
  if (!order) {
    return { updated: false, reason: "order_not_found" };
  }

  if (!MP_METHODS.includes(order.payment?.method)) {
    return { updated: false, reason: "method_mismatch", order };
  }

  const mpPaymentId = String(mpPayment.id || "").trim();
  const mpStatus = String(mpPayment.status || "")
    .trim()
    .toLowerCase();

  if (!mpPaymentId) {
    return { updated: false, reason: "missing_payment_id", order };
  }

  if (
    order.payment.status === "paid" &&
    order.payment.providerPaymentId === mpPaymentId &&
    mpStatus === "approved"
  ) {
    return { updated: false, idempotent: true, order };
  }

  order.payment.provider = "mercadopago";

  if (mpStatus === "approved") {
    const currency = String(mpPayment.currency_id || "").toUpperCase();
    const paidCents = toCents(mpPayment.transaction_amount);
    const expectedCents = toCents(order.total);

    if (
      currency !== "ARS" ||
      !Number.isFinite(paidCents) ||
      paidCents < expectedCents
    ) {
      order.payment.providerStatus = "amount_or_currency_mismatch";
      order.payment.needsReview = true;
      await order.save();
      return { updated: false, reason: "amount_or_currency_mismatch", order };
    }

    order.payment.providerPaymentId = mpPaymentId;
    order.payment.amount = Number(order.total);
    order.payment.status = "paid";
    order.payment.paidAt = mpPayment.date_approved
      ? new Date(mpPayment.date_approved)
      : new Date();

    if (order.status === "cancelled") {
      order.payment.providerStatus = "approved_after_cancel";
      order.payment.needsReview = true;
    } else {
      order.payment.providerStatus = "approved";
    }

    await order.save();
    return { updated: true, order };
  }

  if (["rejected", "cancelled"].includes(mpStatus)) {
    if (order.payment.status === "pending") {
      order.payment.status = "failed";
      order.payment.providerPaymentId = mpPaymentId;
      order.payment.providerStatus = mpStatus;
      await order.save();
      return { updated: true, order };
    }
    return { updated: false, reason: "already_finalized", order };
  }

  if (["refunded", "charged_back"].includes(mpStatus)) {
    if (order.payment.status === "paid") {
      order.payment.status = "refunded";
      order.payment.providerStatus = mpStatus;
      order.payment.needsReview = true;
      await order.save();
      return { updated: true, order };
    }
    return { updated: false, reason: "not_paid", order };
  }

  // pending / in_process / authorized
  order.payment.providerPaymentId = mpPaymentId;
  order.payment.providerStatus = mpStatus || "pending";
  await order.save();
  return { updated: true, order };
};

const fetchMercadoPagoPaymentById = async (paymentId, fetchImpl = fetch) => {
  const accessToken = getMercadoPagoAccessToken();
  const response = await fetchImpl(
    `${MP_API_BASE}/v1/payments/${encodeURIComponent(String(paymentId))}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const mpPayment = await response.json().catch(() => null);
  if (!response.ok || !mpPayment?.id) {
    const error = new Error("No se pudo verificar el pago en Mercado Pago.");
    error.status = 502;
    throw error;
  }

  return mpPayment;
};

const handleMercadoPagoWebhook = async ({
  headers = {},
  query = {},
  body = {},
  fetchImpl = fetch,
  nowMs = Date.now(),
}) => {
  const topic = String(query.type || query.topic || body?.type || "")
    .trim()
    .toLowerCase();

  if (topic && topic !== "payment") {
    return { received: true, ignored: true, reason: `topic_${topic}` };
  }

  const dataId =
    query["data.id"] ??
    body?.data?.id ??
    query.id ??
    null;

  if (!dataId) {
    return { received: true, ignored: true, reason: "missing_data_id" };
  }

  const webhookSecret = (process.env.MP_WEBHOOK_SECRET || "").trim();
  const allowUnsignedInDev =
    process.env.NODE_ENV !== "production" &&
    process.env.MP_ALLOW_UNSIGNED_WEBHOOKS === "true";

  if (webhookSecret) {
    const verification = verifyMercadoPagoWebhookSignature({
      xSignature: headers["x-signature"],
      xRequestId: headers["x-request-id"],
      dataId,
      secret: webhookSecret,
      nowMs,
    });

    if (!verification.valid) {
      const error = new Error("Firma de webhook de Mercado Pago inválida.");
      error.status = 401;
      error.reason = verification.reason;
      throw error;
    }
  } else if (!allowUnsignedInDev) {
    const error = new Error(
      "MP_WEBHOOK_SECRET no está configurado; webhook rechazado por seguridad.",
    );
    error.status = 503;
    throw error;
  }

  const mpPayment = await fetchMercadoPagoPaymentById(dataId, fetchImpl);
  const result = await applyMercadoPagoPaymentToOrder(mpPayment);

  return {
    received: true,
    ...result,
  };
};

const syncMercadoPagoOrderPayment = async ({
  orderId,
  userId,
  role,
  fetchImpl = fetch,
}) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    const error = new Error("ID de pedido inválido.");
    error.status = 400;
    throw error;
  }

  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Pedido no encontrado.");
    error.status = 404;
    throw error;
  }

  if (role === "client") {
    const clientDoc = await Client.findOne({ user: userId, isDeleted: false });
    if (!clientDoc || String(order.client) !== String(clientDoc._id)) {
      const error = new Error("No tenés permisos para consultar este pedido.");
      error.status = 403;
      throw error;
    }
  }

  if (!MP_METHODS.includes(order.payment?.method)) {
    const error = new Error(
      "Solo los pedidos con pago online/tarjeta se sincronizan con Mercado Pago.",
    );
    error.status = 400;
    throw error;
  }

  const accessToken = getMercadoPagoAccessToken();
  const searchUrl = `${MP_API_BASE}/v1/payments/search?external_reference=${encodeURIComponent(String(order._id))}&sort=date_created&criteria=desc`;

  const response = await fetchImpl(searchUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(
      data?.message || "No se pudo consultar el estado del pago en Mercado Pago.",
    );
    error.status = 502;
    throw error;
  }

  const results = Array.isArray(data?.results) ? data.results : [];
  if (results.length === 0) {
    return { synced: false, order };
  }

  const approvedPayment = results.find(
    (p) => String(p.status || "").toLowerCase() === "approved",
  );
  const targetPayment = approvedPayment || results[0];

  const applyResult = await applyMercadoPagoPaymentToOrder(targetPayment);
  return {
    synced: true,
    ...applyResult,
    order: applyResult.order || order,
  };
};

module.exports = {
  getBankTransferInfo,
  verifyMercadoPagoWebhookSignature,
  createMercadoPagoPreference,
  applyMercadoPagoPaymentToOrder,
  handleMercadoPagoWebhook,
  syncMercadoPagoOrderPayment,
};
