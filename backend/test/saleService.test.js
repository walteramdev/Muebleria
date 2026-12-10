const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Sale = require("../src/models/Sale");
const Employee = require("../src/models/Employee");
const CashRegister = require("../src/models/CashRegister");
const Product = require("../src/models/Product");
const { createSale } = require("../src/services/saleService");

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

describe("saleService (reglas financieras P2)", () => {
  it("rechaza pagos con monto 0 o vacío antes de abrir transacción", async () => {
    const empId = new mongoose.Types.ObjectId().toString();
    const prodId = new mongoose.Types.ObjectId().toString();

    await assert.rejects(
      () =>
        createSale({
          employee: empId,
          products: [{ product: prodId, quantity: 1 }],
          payments: [{ method: "cash", amount: 0 }],
        }),
      (err) => err.status === 400,
    );
  });

  it("rechaza sobrepago cuando tarjeta + transferencia superan el total (AUD-037)", async (t) => {
    const empId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();
    const fakeSession = makeFakeSession();

    t.mock.method(mongoose, "startSession", async () => fakeSession);
    t.mock.method(Employee, "findOne", () => makeQuery({ _id: empId, status: "active" }));
    t.mock.method(CashRegister, "findOne", () =>
      makeQuery({ status: "open", movements: [], save: async () => {} }),
    );
    t.mock.method(Product, "findOne", () =>
      makeQuery({ _id: prodId, name: "Mesa", price: 100, stock: 5 }),
    );

    await assert.rejects(
      () =>
        createSale({
          employee: empId.toString(),
          products: [{ product: prodId.toString(), quantity: 1 }],
          payments: [
            { method: "card", amount: 80 },
            { method: "transfer", amount: 30 },
          ],
        }),
      (err) => err.status === 400 && /tarjeta o transferencia/i.test(err.message),
    );

    assert.equal(fakeSession.aborted, true);
    assert.equal(fakeSession.ended, true);
  });

  it("calcula vuelto en pago combinado y registra efectivo neto en CashRegister (AUD-037, AUD-038, AUD-031)", async (t) => {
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
    let createdSalePayload = null;

    t.mock.method(mongoose, "startSession", async () => fakeSession);
    t.mock.method(Employee, "findOne", () => makeQuery({ _id: empId, status: "active" }));
    t.mock.method(CashRegister, "findOne", () => makeQuery(cashRegisterDoc));
    t.mock.method(Product, "findOne", () =>
      makeQuery({ _id: prodId, name: "Sillón", brand: "Chenille", price: 100, stock: 5 }),
    );
    t.mock.method(Product, "findOneAndUpdate", async () => ({ _id: prodId, stock: 4 }));
    t.mock.method(Sale, "create", async (docs) => {
      createdSalePayload = docs[0];
      return [{ _id: new mongoose.Types.ObjectId(), ...docs[0] }];
    });

    const result = await createSale({
      employee: empId.toString(),
      products: [{ product: prodId.toString(), quantity: 1 }],
      payments: [
        { method: "card", amount: 60 },
        { method: "cash", amount: 50 },
      ],
    });

    // Total = 100, card = 60, cash = 50 -> totalPaid = 110, vuelto = 10, efectivo neto en caja = 40
    assert.equal(result.change, 10);
    assert.equal(createdSalePayload.subtotal, 100);
    assert.equal(createdSalePayload.totalDiscount, 0);
    assert.equal(createdSalePayload.total, 100);
    assert.equal(createdSalePayload.change, 10);

    assert.equal(cashRegisterDoc.saved, true);
    assert.equal(cashRegisterDoc.movements.length, 2);
    assert.equal(cashRegisterDoc.movements[0].method, "card");
    assert.equal(cashRegisterDoc.movements[0].amount, 60);
    assert.equal(cashRegisterDoc.movements[1].method, "cash");
    assert.equal(cashRegisterDoc.movements[1].amount, 40);
    assert.equal(fakeSession.committed, true);
  });
});
