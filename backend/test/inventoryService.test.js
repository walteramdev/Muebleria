const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Product = require("../src/models/Product");
const { processProducts, decreaseStock } = require("../src/services/inventoryService");

const makeQuery = (resolvedValue) => ({
  session() {
    return this;
  },
  then(resolve, reject) {
    return Promise.resolve(resolvedValue).then(resolve, reject);
  },
});

describe("inventoryService", () => {
  it("rechaza productId con formato ObjectId inválido", async () => {
    await assert.rejects(
      () =>
        processProducts({
          products: [{ product: "id-invalido", quantity: 1 }],
        }),
      (err) => err.status === 400,
    );
  });

  it("filtra isDeleted: false al buscar productos", async (t) => {
    const productId = new mongoose.Types.ObjectId();
    const calls = [];

    t.mock.method(Product, "findOne", (filter) => {
      calls.push(filter);
      return makeQuery(null);
    });

    await assert.rejects(
      () =>
        processProducts({
          products: [{ product: productId.toString(), quantity: 1 }],
        }),
      (err) => err.status === 404,
    );

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], { _id: productId.toString(), isDeleted: false });
  });

  it("bloquea sobrepasar stock cuando un mismo producto aparece repetido", async (t) => {
    const productId = new mongoose.Types.ObjectId();

    t.mock.method(Product, "findOne", () =>
      makeQuery({
        _id: productId,
        name: "Sillón Nórdico",
        brand: "Chenille",
        price: 100,
        stock: 4,
      }),
    );

    await assert.rejects(
      () =>
        processProducts({
          products: [
            { product: productId.toString(), quantity: 3 },
            { product: productId.toString(), quantity: 2 },
          ],
        }),
      (err) => err.status === 400 && /Stock insuficiente/.test(err.message),
    );
  });

  it("calcula subtotal, totalDiscount y total correctamente con descuentos", async (t) => {
    const p1 = new mongoose.Types.ObjectId();
    const p2 = new mongoose.Types.ObjectId();

    t.mock.method(Product, "findOne", ({ _id }) => {
      if (String(_id) === String(p1)) {
        return makeQuery({
          _id: p1,
          name: "Mesa",
          brand: "Roble",
          price: 200,
          stock: 10,
        });
      }
      return makeQuery({
        _id: p2,
        name: "Silla",
        brand: "Roble",
        price: 50,
        stock: 10,
      });
    });

    const result = await processProducts({
      products: [
        { product: p1.toString(), quantity: 2, discount: 10, discountType: "percentage" },
        { product: p2.toString(), quantity: 1, discount: 15, discountType: "fixed" },
      ],
    });

    assert.equal(result.subtotal, 450);
    assert.equal(result.totalDiscount, 55);
    assert.equal(result.total, 395);
    assert.equal(result.products.length, 2);
  });

  it("decreaseStock exige isDeleted: false, returnDocument: after y arroja 409 sin stock", async (t) => {
    const productId = new mongoose.Types.ObjectId();
    let capturedFilter;
    let capturedOptions;

    t.mock.method(Product, "findOneAndUpdate", (filter, _update, options) => {
      capturedFilter = filter;
      capturedOptions = options;
      return Promise.resolve(null);
    });

    await assert.rejects(
      () => decreaseStock([{ product: productId, quantity: 2 }], { id: "fake-session" }),
      (err) => err.status === 409,
    );

    assert.deepEqual(capturedFilter, {
      _id: productId,
      isDeleted: false,
      stock: { $gte: 2 },
    });
    assert.equal(capturedOptions.returnDocument, "after");
  });
});
