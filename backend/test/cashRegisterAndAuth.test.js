const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const CashRegister = require("../src/models/CashRegister");
const Category = require("../src/models/Category");
const Product = require("../src/models/Product");
const {
  openCashRegister,
  addExpense,
  closeCashRegister,
} = require("../src/services/cashRegisterService");
const authorizeRoles = require("../src/middleware/authorizeRoles");
const {
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../src/controllers/CategoryController");
const { createProduct } = require("../src/controllers/ProductController");

const makeRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe("cashRegisterService (AUD-042 y arqueo)", () => {
  it("rechaza cadena vacía o null en openCashRegister y closeCashRegister", async () => {
    await assert.rejects(
      () => openCashRegister(""),
      (err) => err.status === 400,
    );
    await assert.rejects(
      () => closeCashRegister(null),
      (err) => err.status === 400,
    );
  });

  it("rechaza referencia no string en addExpense", async () => {
    await assert.rejects(
      () => addExpense({ amount: 50, method: "cash", reference: 12345 }),
      (err) => err.status === 400,
    );
  });

  it("calcula expectedAmount solo con efectivo y computa difference al cerrar", async (t) => {
    const openDoc = {
      openingAmount: 1000,
      status: "open",
      movements: [
        { type: "sale", amount: 500, method: "cash" },
        { type: "sale", amount: 800, method: "card" },
        { type: "expense", amount: 200, method: "cash" },
        { type: "expense", amount: 150, method: "transfer" },
      ],
      async save() {},
    };

    t.mock.method(CashRegister, "findOne", async () => openDoc);

    const result = await closeCashRegister(1350, "65f000000000000000000001");

    // 1000 + 500 - 200 = 1300; closing = 1350 -> difference = +50
    assert.equal(result.expectedAmount, 1300);
    assert.equal(result.difference, 50);
    assert.equal(openDoc.status, "closed");
    assert.equal(openDoc.closingAmount, 1350);
    assert.equal(openDoc.expectedAmount, 1300);
    assert.equal(openDoc.difference, 50);
    assert.equal(openDoc.closedBy, "65f000000000000000000001");
    assert.ok(openDoc.closedAt instanceof Date);
  });
});

describe("authorizeRoles middleware", () => {
  it("responde 401 sin req.user, 403 con rol no autorizado y llama next() si coincide", () => {
    const mw = authorizeRoles("manager", "admin");

    const res401 = makeRes();
    mw({}, res401, () => assert.fail("No debía llamar next()"));
    assert.equal(res401.statusCode, 401);

    const res403 = makeRes();
    mw({ user: { role: "client" } }, res403, () => assert.fail("No debía llamar next()"));
    assert.equal(res403.statusCode, 403);

    let nextCalled = false;
    mw({ user: { role: "manager" } }, makeRes(), () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });
});

describe("CategoryController y ProductController integridad referencial ObjectId (AUD-021b)", () => {
  it("impide borrar una categoría que tiene productos activos asociados por ObjectId (409)", async (t) => {
    const catId = new mongoose.Types.ObjectId();
    let capturedFilter = null;

    t.mock.method(Category, "findOne", async () => ({
      _id: catId,
      name: "Living",
      isDeleted: false,
      async save() {},
    }));
    t.mock.method(Product, "countDocuments", async (filter) => {
      capturedFilter = filter;
      return 3;
    });

    const res = makeRes();
    await deleteCategory({ params: { id: catId.toString() } }, res, (err) => {
      assert.fail(`No esperaba next(err): ${err?.message}`);
    });

    assert.equal(res.statusCode, 409);
    assert.deepEqual(capturedFilter, { isDeleted: false, category: catId });
    assert.match(res.body.message, /3 producto\(s\)/);
  });

  it("createCategory normaliza shortDescription y deduplica subcategories como subdocumentos", async (t) => {
    let createdPayload = null;
    t.mock.method(Category, "findOne", async () => null);
    t.mock.method(Category, "create", async (payload) => {
      createdPayload = payload;
      return { _id: new mongoose.Types.ObjectId(), ...payload };
    });

    const res = makeRes();
    await createCategory(
      {
        body: {
          name: " Comedor ",
          shortDescription: " Mesas y sillas ",
          subcategories: [
            { name: "Sillas" },
            { name: " Mesas " },
            { name: "sillas" },
            { name: "Aparadores" },
          ],
          image: "https://example.com/comedor.jpg",
        },
      },
      res,
      (err) => assert.fail(`No esperaba next(err): ${err?.message}`),
    );

    assert.equal(res.statusCode, 201);
    assert.equal(createdPayload.shortDescription, "Mesas y sillas");
    assert.deepEqual(createdPayload.subcategories, [
      { name: "Sillas" },
      { name: "Mesas" },
      { name: "Aparadores" },
    ]);
  });

  it("updateCategory preserva _id al renombrar y bloquea 409 al quitar subcategoría con productos activos", async (t) => {
    const catId = new mongoose.Types.ObjectId();
    const subSillasId = new mongoose.Types.ObjectId();
    const subMesasId = new mongoose.Types.ObjectId();

    const categoryDoc = {
      _id: catId,
      name: "Comedor",
      subcategories: [
        { _id: subSillasId, name: "Sillas" },
        { _id: subMesasId, name: "Mesas" },
      ],
      saved: false,
      async save() {
        this.saved = true;
      },
    };

    t.mock.method(Category, "findOne", async () => categoryDoc);
    t.mock.method(Product, "countDocuments", async (filter) => {
      assert.deepEqual(filter, {
        isDeleted: false,
        category: catId,
        subcategory: { $in: [subMesasId.toString()] },
      });
      return 2;
    });

    // Intentar eliminar Mesas (tiene 2 productos) -> 409
    const res409 = makeRes();
    await updateCategory(
      {
        params: { id: catId.toString() },
        body: {
          subcategories: [{ _id: subSillasId.toString(), name: "Sillones" }],
        },
      },
      res409,
      (err) => assert.fail(`No esperaba next(err): ${err?.message}`),
    );

    assert.equal(res409.statusCode, 409);
    assert.equal(categoryDoc.saved, false);

    // Renombrar Sillas -> Sillones conservando ambos _id -> 200
    const res200 = makeRes();
    await updateCategory(
      {
        params: { id: catId.toString() },
        body: {
          subcategories: [
            { _id: subSillasId.toString(), name: "Sillones" },
            { _id: subMesasId.toString(), name: "Mesas" },
          ],
        },
      },
      res200,
      (err) => assert.fail(`No esperaba next(err): ${err?.message}`),
    );

    assert.equal(res200.statusCode, 200);
    assert.equal(categoryDoc.saved, true);
    assert.equal(categoryDoc.subcategories[0]._id, subSillasId.toString());
    assert.equal(categoryDoc.subcategories[0].name, "Sillones");
  });

  it("createProduct resuelve category/subcategory ObjectId y rechaza subcategoría inválida", async (t) => {
    const catId = new mongoose.Types.ObjectId();
    const subId = new mongoose.Types.ObjectId();

    t.mock.method(Category, "findOne", async () => ({
      _id: catId,
      name: "Comedor",
      subcategories: [{ _id: subId, name: "Sillas" }],
      isDeleted: false,
    }));

    let forwardedError = null;
    await createProduct(
      {
        body: {
          barcode: "123",
          name: "Silla Roble",
          description: "Desc",
          price: 100,
          stock: 5,
          category: catId.toString(),
          subcategory: "Colchones",
          images: [{ url: "https://example.com/a.jpg", public_id: "a" }],
        },
      },
      makeRes(),
      (err) => {
        forwardedError = err;
      },
    );

    assert.ok(forwardedError);
    assert.equal(forwardedError.status, 400);
    assert.match(forwardedError.message, /no pertenece a la categoría/i);
  });
});
