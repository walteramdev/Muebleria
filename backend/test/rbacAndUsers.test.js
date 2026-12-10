const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const User = require("../src/models/User");
const Employee = require("../src/models/Employee");
const Client = require("../src/models/Client");
const {
  canManageTargetRole,
  canAssignRole,
} = require("../src/utils/roleHierarchy");
const { protect } = require("../src/middleware/authMiddleware");
const {
  registerUser,
  createUserByStaff,
  updateUser,
  updateUserRole,
  softDeleteUser,
} = require("../src/controllers/UserController");
const {
  createEmployee,
  suspendEmployee,
  deleteEmployee,
} = require("../src/controllers/EmployeeController");
const {
  getClientById,
  getMyClientProfile,
} = require("../src/controllers/ClientController");

const makeRes = () => ({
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
});

const makeSelectQuery = (resolvedValue) => ({
  select() {
    return Promise.resolve(resolvedValue);
  },
  populate() {
    return Promise.resolve(resolvedValue);
  },
});

describe("roleHierarchy (admin > manager > employee > client)", () => {
  it("aplica jerarquía estricta correctamente", () => {
    assert.equal(canManageTargetRole("admin", "admin"), true);
    assert.equal(canManageTargetRole("admin", "manager"), true);
    assert.equal(canManageTargetRole("admin", "employee"), true);
    assert.equal(canManageTargetRole("admin", "client"), true);

    assert.equal(canManageTargetRole("manager", "client"), true);
    assert.equal(canManageTargetRole("manager", "employee"), true);
    assert.equal(canManageTargetRole("manager", "manager"), false);
    assert.equal(canManageTargetRole("manager", "admin"), false);

    assert.equal(canManageTargetRole("employee", "client"), false);
    assert.equal(canManageTargetRole("employee", "employee"), false);
    assert.equal(canManageTargetRole("employee", "manager"), false);
    assert.equal(canManageTargetRole("client", "client"), false);

    assert.equal(canAssignRole("manager", "employee"), true);
    assert.equal(canAssignRole("manager", "manager"), false);
    assert.equal(canAssignRole("manager", "admin"), false);
    assert.equal(canAssignRole("admin", "manager"), true);
  });
});

describe("protect middleware con revocación en BD (AUD-007)", () => {
  it("rechaza con 401 un JWT válido si el usuario fue desactivado o borrado en BD", async (t) => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-p4";
    t.after(() => {
      process.env.JWT_SECRET = prevSecret;
    });

    const userId = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign(
      { id: userId, username: "emp1", role: "employee" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    t.mock.method(User, "findOne", () => makeSelectQuery(null));

    const req = { cookies: { authToken: token }, header: () => null };
    const res = makeRes();
    let nextCalled = false;

    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  it("hidrata req.user con email y rol actualizado desde BD", async (t) => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-p4";
    t.after(() => {
      process.env.JWT_SECRET = prevSecret;
    });

    const userId = new mongoose.Types.ObjectId();
    const token = jwt.sign(
      { id: userId.toString(), username: "emp1", role: "employee" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    t.mock.method(User, "findOne", () =>
      makeSelectQuery({
        _id: userId,
        username: "emp1",
        email: "emp1@chenille.com",
        role: "manager",
      }),
    );

    const req = { cookies: { authToken: token }, header: () => null };
    const res = makeRes();
    let nextCalled = false;

    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.email, "emp1@chenille.com");
    assert.equal(req.user.role, "manager");
  });
});

describe("UserController (AUD-008 a AUD-011)", () => {
  it("rechaza contraseñas menores a 8 caracteres en registerUser", async () => {
    const res = makeRes();
    await registerUser(
      {
        body: {
          username: "cliente1",
          email: "Cliente@Test.com",
          password: "1234567",
        },
      },
      res,
      (err) => assert.fail(err?.message),
    );

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /8 caracteres/);
  });

  it("impide que manager cree usuarios manager o admin en createUserByStaff (403)", async () => {
    const res = makeRes();
    await createUserByStaff(
      {
        user: { id: new mongoose.Types.ObjectId().toString(), role: "manager" },
        body: {
          username: "otroManager",
          email: "m2@chenille.com",
          password: "Password123",
          role: "manager",
        },
      },
      res,
      (err) => assert.fail(err?.message),
    );

    assert.equal(res.statusCode, 403);
  });

  it("impide que manager modifique o elimine cuentas admin/manager y marca isActive: false al borrar", async (t) => {
    const targetId = new mongoose.Types.ObjectId();
    const actorId = new mongoose.Types.ObjectId();

    t.mock.method(User, "findOne", async () => ({
      _id: targetId,
      role: "admin",
      isDeleted: false,
    }));

    const resUpdate = makeRes();
    await updateUser(
      {
        params: { id: targetId.toString() },
        user: { id: actorId.toString(), role: "manager" },
        body: { username: "hacked" },
      },
      resUpdate,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resUpdate.statusCode, 403);

    const resDelete = makeRes();
    await softDeleteUser(
      {
        params: { id: targetId.toString() },
        user: { id: actorId.toString(), role: "manager" },
      },
      resDelete,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resDelete.statusCode, 403);

    // Admin borrando a employee -> marca isDeleted: true e isActive: false
    const empId = new mongoose.Types.ObjectId();
    let deleteUpdatePayload = null;
    t.mock.method(User, "findOne", async () => ({
      _id: empId,
      role: "employee",
      isDeleted: false,
    }));
    t.mock.method(User, "findByIdAndUpdate", async (_id, payload) => {
      deleteUpdatePayload = payload;
      return { _id: empId, ...payload };
    });

    const resOk = makeRes();
    await softDeleteUser(
      {
        params: { id: empId.toString() },
        user: { id: actorId.toString(), role: "admin" },
      },
      resOk,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resOk.statusCode, 200);
    assert.equal(deleteUpdatePayload.isDeleted, true);
    assert.equal(deleteUpdatePayload.isActive, false);
  });

  it("impide que un admin cambie su propio rol", async () => {
    const adminId = new mongoose.Types.ObjectId().toString();
    const res = makeRes();

    await updateUserRole(
      {
        params: { id: adminId },
        user: { id: adminId, role: "admin" },
        body: { role: "client" },
      },
      res,
      (err) => assert.fail(err?.message),
    );

    assert.equal(res.statusCode, 400);
  });
});

describe("EmployeeController y ClientController (AUD-022, AUD-026, jerarquía)", () => {
  it("permite a admin crear legajo Employee para un manager (AUD-026) pero bloquea a manager crear legajo de admin", async (t) => {
    const targetManagerUserId = new mongoose.Types.ObjectId();

    t.mock.method(User, "findOne", async () => ({
      _id: targetManagerUserId,
      role: "manager",
      isActive: true,
      isDeleted: false,
    }));
    t.mock.method(Employee, "findOne", async () => null);
    t.mock.method(Employee, "create", async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));

    // Manager intentando crear legajo de otro manager -> 403
    const resManager = makeRes();
    await createEmployee(
      {
        user: { role: "manager" },
        body: {
          userId: targetManagerUserId.toString(),
          nationalId: "30111222",
          firstName: "Ana",
          lastName: "López",
          phone: "123456",
          address: "Calle 1",
          maritalStatus: "single",
        },
      },
      resManager,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resManager.statusCode, 403);

    // Admin creando legajo de manager -> 201
    const resAdmin = makeRes();
    await createEmployee(
      {
        user: { role: "admin" },
        body: {
          userId: targetManagerUserId.toString(),
          nationalId: "30111222",
          firstName: "Ana",
          lastName: "López",
          phone: "123456",
          address: "Calle 1",
          maritalStatus: "single",
          notes: "Encargada turno mañana",
        },
      },
      resAdmin,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resAdmin.statusCode, 201);
    assert.equal(resAdmin.body.employee.notes, "Encargada turno mañana");
  });

  it("impide que manager suspenda o elimine el legajo de un admin o de otro manager (403)", async (t) => {
    const empId = new mongoose.Types.ObjectId();

    t.mock.method(Employee, "findOne", () =>
      makeSelectQuery({
        _id: empId,
        status: "active",
        user: { _id: new mongoose.Types.ObjectId(), role: "manager" },
      }),
    );

    let errSuspend = null;
    await suspendEmployee(
      { params: { id: empId.toString() }, user: { role: "manager" } },
      makeRes(),
      (err) => {
        errSuspend = err;
      },
    );
    assert.equal(errSuspend?.status, 403);

    let errDelete = null;
    await deleteEmployee(
      { params: { id: empId.toString() }, user: { role: "manager" } },
      makeRes(),
      (err) => {
        errDelete = err;
      },
    );
    assert.equal(errDelete?.status, 403);
  });

  it("getClientById autoriza a employee y manager además de admin y el dueño (AUD-022)", async (t) => {
    const clientId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();

    t.mock.method(Client, "findOne", async () => ({
      _id: clientId,
      user: ownerId,
      firstName: "Juan",
    }));

    const resEmployee = makeRes();
    await getClientById(
      {
        params: { id: clientId.toString() },
        user: { id: new mongoose.Types.ObjectId().toString(), role: "employee" },
      },
      resEmployee,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resEmployee.statusCode, 200);

    const resOtherClient = makeRes();
    await getClientById(
      {
        params: { id: clientId.toString() },
        user: { id: new mongoose.Types.ObjectId().toString(), role: "client" },
      },
      resOtherClient,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resOtherClient.statusCode, 403);
  });

  it("getMyClientProfile devuelve el perfil propio o null sin error si aún no existe", async (t) => {
    const ownerId = new mongoose.Types.ObjectId();
    const clientId = new mongoose.Types.ObjectId();

    const mockFind = t.mock.method(Client, "findOne", async () => ({
      _id: clientId,
      user: ownerId,
      firstName: "Sofía",
    }));

    const resFound = makeRes();
    await getMyClientProfile(
      { user: { id: ownerId.toString(), role: "client" } },
      resFound,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resFound.statusCode, 200);
    assert.equal(resFound.body.client._id.toString(), clientId.toString());

    mockFind.mock.mockImplementation(async () => null);
    const resEmpty = makeRes();
    await getMyClientProfile(
      { user: { id: ownerId.toString(), role: "client" } },
      resEmpty,
      (err) => assert.fail(err?.message),
    );
    assert.equal(resEmpty.statusCode, 200);
    assert.equal(resEmpty.body.client, null);
  });
});
