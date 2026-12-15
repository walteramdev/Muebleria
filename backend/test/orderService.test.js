const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Order = require("../src/models/Order");
const Sale = require("../src/models/Sale");
const Client = require("../src/models/Client");
const Employee = require("../src/models/Employee");
const CashRegister = require("../src/models/CashRegister");
const Product = require("../src/models/Product");
const {
  createOrder,
  confirmOrder,
  updateOrderPaymentStatus,
  submitTransferReceipt,
  cancelOrder,
} = require("../src/services/orderService");

const makeQuery = (resolvedValue) => ({
  session() {
    return this;
  },
  then(resolve, reject) {
    return Promise.resolve(resolvedValue).then(resolve, reject);
  },
});

const makeFakeSession = () => ({
  committed: false,
  aborted: false,
  ended: false,
  startTransaction() {},
  async commitTransaction() {
    this.committed = true;
  },
  async abortTransaction() {
    this.aborted = true;
  },
  async endSession() {
    this.ended = true;
  },
});

describe("orderService (seguridad P0 y flujo P2)", () => {
  it("rechaza crear pedido si el usuario no tiene perfil Client activo (AUD-035)", async (t) => {
    const userId = new mongoose.Types.ObjectId().toString();
    const prodId = new mongoose.Types.ObjectId().toString();

    t.mock.method(Client, "findOne", async () => null);

    await assert.rejects(
      () =>
        createOrder({
          userId,
          products: [{ product: prodId, quantity: 1 }],
          paymentMethod: "transfer",
        }),
      (err) => err.status === 403,
    );
  });

  it("ignora auto-descuentos enviados por el cliente y usa el Client derivado de userId (AUD-035)", async (t) => {
    const userId = new mongoose.Types.ObjectId();
    const clientId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();
    let createdOrderPayload = null;

    t.mock.method(Client, "findOne", async (filter) => {
      assert.deepEqual(filter, {
        user: userId.toString(),
        isDeleted: false,
        status: "active",
      });
      return { _id: clientId, user: userId };
    });

    t.mock.method(Order, "countDocuments", async () => 0);

    t.mock.method(Product, "findOne", () =>
      makeQuery({ _id: prodId, name: "Mesa", brand: "Roble", price: 500, stock: 3 }),
    );

    t.mock.method(Order, "create", async (payload) => {
      createdOrderPayload = payload;
      return { _id: new mongoose.Types.ObjectId(), ...payload };
    });

    await createOrder({
      userId: userId.toString(),
      products: [
        {
          product: prodId.toString(),
          quantity: 1,
          discount: 100,
          discountType: "percentage",
        },
      ],
      paymentMethod: "transfer",
    });

    assert.equal(String(createdOrderPayload.client), String(clientId));
    assert.equal(createdOrderPayload.subtotal, 500);
    assert.equal(createdOrderPayload.totalDiscount, 0);
    assert.equal(createdOrderPayload.total, 500);
    assert.equal(createdOrderPayload.products[0].discount, 0);
  });

  it("updateOrderPaymentStatus aprueba pago de pedido pendiente (AUD-034)", async (t) => {
    const orderId = new mongoose.Types.ObjectId();
    const orderDoc = {
      _id: orderId,
      status: "pending",
      payment: { method: "cash", status: "pending", amount: 300 },
      saved: false,
      async save() {
        this.saved = true;
      },
    };

    t.mock.method(Order, "findById", async () => orderDoc);

    const updated = await updateOrderPaymentStatus(orderId.toString(), "paid");
    assert.equal(updated.payment.status, "paid");
    assert.equal(orderDoc.saved, true);
  });

  it("confirmOrder imputa a caja abierta solo cuando payment.method === cash (AUD-033)", async (t) => {
    const orderId = new mongoose.Types.ObjectId();
    const empId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();
    const fakeSession = makeFakeSession();
    const cashRegisterDoc = {
      status: "open",
      movements: [],
      saved: false,
      async save() {
        this.saved = true;
      },
    };
    const orderDoc = {
      _id: orderId,
      client: new mongoose.Types.ObjectId(),
      status: "pending",
      subtotal: 400,
      totalDiscount: 0,
      total: 400,
      products: [{ product: prodId, name: "Silla", quantity: 2, price: 200, subtotal: 400 }],
      payment: { method: "cash", status: "paid", amount: 400 },
      async save() {},
    };

    t.mock.method(mongoose, "startSession", async () => fakeSession);
    t.mock.method(Employee, "findOne", () => makeQuery({ _id: empId, status: "active" }));
    t.mock.method(Order, "findById", () => makeQuery(orderDoc));
    t.mock.method(CashRegister, "findOne", () => makeQuery(cashRegisterDoc));
    t.mock.method(Product, "findOneAndUpdate", async () => ({ _id: prodId, stock: 8 }));
    t.mock.method(Sale, "create", async (docs) => [
      { _id: new mongoose.Types.ObjectId(), ...docs[0] },
    ]);

    const result = await confirmOrder(orderId.toString(), empId.toString());

    assert.equal(result.order.status, "confirmed");
    assert.equal(cashRegisterDoc.saved, true);
    assert.equal(cashRegisterDoc.movements.length, 1);
    assert.equal(cashRegisterDoc.movements[0].method, "cash");
    assert.equal(cashRegisterDoc.movements[0].amount, 400);
    assert.equal(fakeSession.committed, true);
  });

  it("createOrder rechaza con 429 si el cliente supera el límite de pedidos pendientes", async (t) => {
    const userId = new mongoose.Types.ObjectId();
    const clientId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();

    t.mock.method(Client, "findOne", async () => ({ _id: clientId, user: userId }));
    t.mock.method(Order, "countDocuments", async () => 5);

    await assert.rejects(
      () =>
        createOrder({
          userId: userId.toString(),
          products: [{ product: prodId.toString(), quantity: 1 }],
          paymentMethod: "transfer",
        }),
      (err) => err.status === 429,
    );
  });

  it("submitTransferReceipt rechaza URLs fuera de Cloudinary y nunca marca paid automáticamente", async (t) => {
    const userId = new mongoose.Types.ObjectId();
    const clientId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const orderDoc = {
      _id: orderId,
      client: clientId,
      status: "pending",
      payment: { method: "transfer", status: "pending", amount: 1200 },
      async save() {},
    };

    t.mock.method(Client, "findOne", async () => ({ _id: clientId, user: userId }));
    t.mock.method(Order, "findById", async () => orderDoc);

    await assert.rejects(
      () =>
        submitTransferReceipt({
          orderId: orderId.toString(),
          userId: userId.toString(),
          receiptUrl: "https://evil.example.com/phishing.png",
        }),
      (err) => err.status === 400,
    );

    const updated = await submitTransferReceipt({
      orderId: orderId.toString(),
      userId: userId.toString(),
      receiptReference: "OP-998877",
      receiptUrl:
        "https://res.cloudinary.com/dueakzjkm/image/upload/v1/comprobante.jpg",
    });

    assert.equal(updated.payment.status, "pending");
    assert.equal(updated.payment.receiptReference, "OP-998877");
    assert.ok(updated.payment.receiptUploadedAt instanceof Date);
  });

  it("cancelOrder impide al cliente cancelar un pedido ya pagado pero permite cancelar impago", async (t) => {
    const userId = new mongoose.Types.ObjectId();
    const clientId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();

    const paidOrder = {
      _id: orderId,
      client: clientId,
      status: "pending",
      payment: { method: "card", status: "paid" },
      async save() {},
    };

    t.mock.method(Client, "findOne", async () => ({ _id: clientId, user: userId }));
    const findMock = t.mock.method(Order, "findById", async () => paidOrder);

    await assert.rejects(
      () =>
        cancelOrder({
          orderId: orderId.toString(),
          userId: userId.toString(),
          role: "client",
        }),
      (err) => err.status === 400,
    );

    const unpaidOrder = {
      _id: orderId,
      client: clientId,
      status: "pending",
      payment: { method: "cash", status: "pending" },
      saved: false,
      async save() {
        this.saved = true;
      },
    };
    findMock.mock.mockImplementation(async () => unpaidOrder);

    const cancelled = await cancelOrder({
      orderId: orderId.toString(),
      userId: userId.toString(),
      role: "client",
    });

    assert.equal(cancelled.status, "cancelled");
    assert.equal(unpaidOrder.saved, true);
  });
});
