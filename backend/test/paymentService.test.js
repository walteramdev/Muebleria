const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");

const Order = require("../src/models/Order");
const Client = require("../src/models/Client");
const {
  verifyMercadoPagoWebhookSignature,
  createMercadoPagoPreference,
  applyMercadoPagoPaymentToOrder,
  handleMercadoPagoWebhook,
} = require("../src/services/paymentService");

const signMercadoPago = ({ dataId, requestId, ts, secret }) => {
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${ts};`;
  const v1 = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");
  return `ts=${ts},v1=${v1}`;
};

describe("paymentService — seguridad Mercado Pago Checkout Pro", () => {
  it("verifica firma HMAC-SHA256 válida, rechaza alterada y rechaza timestamp expirado", () => {
    const secret = "test-mp-webhook-secret";
    const nowMs = 1_750_000_000_000;
    const validTs = Math.floor(nowMs / 1000);
    const dataId = "987654321";
    const requestId = "req-abc-123";

    const validSig = signMercadoPago({
      dataId,
      requestId,
      ts: validTs,
      secret,
    });

    assert.equal(
      verifyMercadoPagoWebhookSignature({
        xSignature: validSig,
        xRequestId: requestId,
        dataId,
        secret,
        nowMs,
      }).valid,
      true,
    );

    // Firma alterada
    assert.equal(
      verifyMercadoPagoWebhookSignature({
        xSignature: validSig.slice(0, -2) + "ff",
        xRequestId: requestId,
        dataId,
        secret,
        nowMs,
      }).valid,
      false,
    );

    // Replay con timestamp viejo (> 5 min)
    const oldTs = validTs - 600;
    const oldSig = signMercadoPago({
      dataId,
      requestId,
      ts: oldTs,
      secret,
    });
    const expiredResult = verifyMercadoPagoWebhookSignature({
      xSignature: oldSig,
      xRequestId: requestId,
      dataId,
      secret,
      nowMs,
    });
    assert.equal(expiredResult.valid, false);
    assert.equal(expiredResult.reason, "expired_timestamp");
  });

  it("handleMercadoPagoWebhook falla cerrado (503) sin MP_WEBHOOK_SECRET y 401 con firma inválida", async () => {
    const prevSecret = process.env.MP_WEBHOOK_SECRET;
    const prevAllow = process.env.MP_ALLOW_UNSIGNED_WEBHOOKS;

    try {
      delete process.env.MP_WEBHOOK_SECRET;
      delete process.env.MP_ALLOW_UNSIGNED_WEBHOOKS;

      await assert.rejects(
        () =>
          handleMercadoPagoWebhook({
            headers: {},
            query: { type: "payment", "data.id": "12345" },
            body: {},
          }),
        (err) => err.status === 503,
      );

      process.env.MP_WEBHOOK_SECRET = "my-secret";
      await assert.rejects(
        () =>
          handleMercadoPagoWebhook({
            headers: { "x-signature": "ts=123,v1=deadbeef" },
            query: { type: "payment", "data.id": "12345" },
            body: {},
          }),
        (err) => err.status === 401,
      );
    } finally {
      if (prevSecret === undefined) delete process.env.MP_WEBHOOK_SECRET;
      else process.env.MP_WEBHOOK_SECRET = prevSecret;
      if (prevAllow === undefined) delete process.env.MP_ALLOW_UNSIGNED_WEBHOOKS;
      else process.env.MP_ALLOW_UNSIGNED_WEBHOOKS = prevAllow;
    }
  });

  it("applyMercadoPagoPaymentToOrder bloquea monto inferior o moneda distinta y marca needsReview", async (t) => {
    const orderId = new mongoose.Types.ObjectId();
    const orderDoc = {
      _id: orderId,
      status: "pending",
      total: 100000,
      payment: { method: "card", status: "pending", amount: 100000 },
      async save() {},
    };

    t.mock.method(Order, "findById", async () => orderDoc);

    const lowAmountResult = await applyMercadoPagoPaymentToOrder({
      id: "mp-101",
      external_reference: orderId.toString(),
      status: "approved",
      currency_id: "ARS",
      transaction_amount: 50000,
    });

    assert.equal(lowAmountResult.updated, false);
    assert.equal(lowAmountResult.reason, "amount_or_currency_mismatch");
    assert.equal(orderDoc.payment.status, "pending");
    assert.equal(orderDoc.payment.needsReview, true);

    // Ahora pago válido ARS exacto -> marca paid e idempotente en reintento
    orderDoc.payment.needsReview = false;
    const validResult = await applyMercadoPagoPaymentToOrder({
      id: "mp-102",
      external_reference: orderId.toString(),
      status: "approved",
      currency_id: "ARS",
      transaction_amount: 100000,
    });

    assert.equal(validResult.updated, true);
    assert.equal(orderDoc.payment.status, "paid");
    assert.equal(orderDoc.payment.providerPaymentId, "mp-102");

    const retryResult = await applyMercadoPagoPaymentToOrder({
      id: "mp-102",
      external_reference: orderId.toString(),
      status: "approved",
      currency_id: "ARS",
      transaction_amount: 100000,
    });
    assert.equal(retryResult.idempotent, true);
  });

  it("marca paid + needsReview si un pago aprobado llega sobre un pedido ya cancelado", async (t) => {
    const orderId = new mongoose.Types.ObjectId();
    const orderDoc = {
      _id: orderId,
      status: "cancelled",
      total: 45000,
      payment: { method: "card", status: "pending", amount: 45000 },
      async save() {},
    };

    t.mock.method(Order, "findById", async () => orderDoc);

    const result = await applyMercadoPagoPaymentToOrder({
      id: "mp-late-1",
      external_reference: orderId.toString(),
      status: "approved",
      currency_id: "ARS",
      transaction_amount: 45000,
    });

    assert.equal(result.updated, true);
    assert.equal(orderDoc.payment.status, "paid");
    assert.equal(orderDoc.payment.needsReview, true);
    assert.equal(orderDoc.payment.providerStatus, "approved_after_cancel");
  });

  it("createMercadoPagoPreference usa solo montos de BD y rechaza si otro cliente intenta pagarlo (403)", async (t) => {
    const ownerUserId = new mongoose.Types.ObjectId();
    const ownerClientId = new mongoose.Types.ObjectId();
    const otherClientId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();

    const prevToken = process.env.MP_ACCESS_TOKEN;
    process.env.MP_ACCESS_TOKEN = "TEST-fake-token";

    try {
      const orderDoc = {
        _id: orderId,
        orderNumber: "PED-1",
        client: ownerClientId,
        status: "pending",
        total: 120000,
        totalDiscount: 0,
        products: [
          { product: prodId, name: "Sillón", quantity: 2, price: 60000, subtotal: 120000 },
        ],
        payment: { method: "card", status: "pending", amount: 120000 },
        async save() {},
      };

      const findClientMock = t.mock.method(Client, "findOne", async () => ({
        _id: otherClientId,
      }));
      t.mock.method(Order, "findById", async () => orderDoc);

      await assert.rejects(
        () =>
          createMercadoPagoPreference({
            orderId: orderId.toString(),
            userId: new mongoose.Types.ObjectId().toString(),
          }),
        (err) => err.status === 403,
      );

      // Ahora el dueño sí puede generar preferencia con los precios del snapshot en BD
      findClientMock.mock.mockImplementation(async () => ({
        _id: ownerClientId,
        user: ownerUserId,
      }));

      let capturedBody = null;
      const fakeFetch = async (_url, options) => {
        capturedBody = JSON.parse(options.body);
        return {
          ok: true,
          async json() {
            return {
              id: "pref-999",
              sandbox_init_point: "https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-999",
            };
          },
        };
      };

      const pref = await createMercadoPagoPreference({
        orderId: orderId.toString(),
        userId: ownerUserId.toString(),
        fetchImpl: fakeFetch,
      });

      assert.equal(pref.preferenceId, "pref-999");
      assert.equal(pref.sandbox, true);
      assert.equal(capturedBody.external_reference, orderId.toString());
      assert.equal(capturedBody.items[0].unit_price, 60000);
      assert.equal(capturedBody.items[0].quantity, 2);
      assert.equal(orderDoc.payment.preferenceId, "pref-999");
    } finally {
      if (prevToken === undefined) delete process.env.MP_ACCESS_TOKEN;
      else process.env.MP_ACCESS_TOKEN = prevToken;
    }
  });
});
