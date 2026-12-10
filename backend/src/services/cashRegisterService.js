const CashRegister = require("../models/CashRegister");

const parseRequiredNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return NaN;
  }
  return Number(value);
};

/**
 * Abre una nueva caja.
 *
 * Solo puede existir una caja abierta
 * al mismo tiempo.
 */
const openCashRegister = async (openingAmount, userId = null) => {
  // ---------------------------------
  // Validar monto inicial
  // ---------------------------------

  const amount = parseRequiredNumber(openingAmount);

  if (!Number.isFinite(amount) || amount < 0) {
    const error = new Error(
      "El monto inicial de la caja debe ser un número mayor o igual a 0.",
    );

    error.status = 400;
    throw error;
  }

  // ---------------------------------
  // Comprobar si ya existe una caja abierta
  // ---------------------------------

  const existingCashRegister = await CashRegister.findOne({
    status: "open",
  });

  if (existingCashRegister) {
    const error = new Error(
      "Ya existe una caja abierta. Debe cerrarla antes de abrir una nueva.",
    );

    error.status = 409;
    throw error;
  }

  // ---------------------------------
  // Crear caja
  // ---------------------------------

  try {
    const cashRegister = await CashRegister.create({
      openingAmount: Number(amount.toFixed(2)),
      openedBy: userId || null,
      status: "open",
      movements: [],
    });

    return cashRegister;
  } catch (error) {
    if (error.code === 11000) {
      const conflictError = new Error(
        "Ya existe una caja abierta. Debe cerrarla antes de abrir una nueva.",
      );
      conflictError.status = 409;
      throw conflictError;
    }
    throw error;
  }
};

/**
 * Obtiene historial completo de cajas (más recientes primero).
 */
const getCashRegisters = async () => {
  return CashRegister.find()
    .sort({ createdAt: -1 })
    .populate("openedBy", "username email role")
    .populate("closedBy", "username email role");
};

/**
 * Obtiene la caja actualmente abierta.
 */
const getOpenCashRegister = async () => {
  const cashRegister = await CashRegister.findOne({
    status: "open",
  });

  return cashRegister;
};

/**
 * Registra un gasto en la caja abierta.
 */
const addExpense = async ({ amount, method, reference = "" }) => {
  const expenseAmount = parseRequiredNumber(amount);

  // ---------------------------------
  // Validar monto
  // ---------------------------------

  if (!Number.isFinite(expenseAmount) || expenseAmount <= 0) {
    const error = new Error(
      "El monto del gasto debe ser un número mayor a 0.",
    );

    error.status = 400;
    throw error;
  }

  if (
    reference !== undefined &&
    reference !== null &&
    typeof reference !== "string"
  ) {
    const error = new Error("La referencia del gasto debe ser texto.");
    error.status = 400;
    throw error;
  }

  const normalizedReference =
    typeof reference === "string" ? reference.trim() : "";

  // ---------------------------------
  // Validar método
  // ---------------------------------

  const allowedPaymentMethods = ["cash", "card", "transfer"];

  if (!allowedPaymentMethods.includes(method)) {
    const error = new Error("Método de pago inválido.");

    error.status = 400;
    throw error;
  }

  // ---------------------------------
  // Buscar caja abierta
  // ---------------------------------

  const cashRegister = await CashRegister.findOne({
    status: "open",
  });

  if (!cashRegister) {
    const error = new Error(
      "No hay ninguna caja abierta para registrar el gasto.",
    );

    error.status = 404;
    throw error;
  }

  // ---------------------------------
  // Registrar movimiento
  // ---------------------------------

  cashRegister.movements.push({
    type: "expense",
    amount: Number(expenseAmount.toFixed(2)),
    method,
    reference: normalizedReference,
  });

  await cashRegister.save();

  return cashRegister;
};

/**
 * Cierra la caja actualmente abierta.
 *
 * closingAmount representa el dinero contado
 * físicamente al momento del cierre.
 */
const closeCashRegister = async (closingAmount, userId = null) => {
  // ---------------------------------
  // Validar monto de cierre
  // ---------------------------------

  const amount = parseRequiredNumber(closingAmount);

  if (!Number.isFinite(amount) || amount < 0) {
    const error = new Error(
      "El monto de cierre debe ser un número mayor o igual a 0.",
    );

    error.status = 400;
    throw error;
  }

  // ---------------------------------
  // Buscar caja abierta
  // ---------------------------------

  const cashRegister = await CashRegister.findOne({
    status: "open",
  });

  if (!cashRegister) {
    const error = new Error("No hay ninguna caja abierta para cerrar.");

    error.status = 404;
    throw error;
  }

  // ---------------------------------
  // Calcular monto esperado
  // ---------------------------------

  let expectedAmount = Number(cashRegister.openingAmount);

  for (const movement of cashRegister.movements) {
    const movementAmount = Number(movement.amount);

    // Solo afecta al efectivo físico.
    if (movement.method !== "cash") {
      continue;
    }

    if (movement.type === "sale") {
      expectedAmount += movementAmount;
    }

    if (movement.type === "expense") {
      expectedAmount -= movementAmount;
    }
  }

  expectedAmount = Number(expectedAmount.toFixed(2));

  // ---------------------------------
  // Calcular diferencia
  // ---------------------------------

  const difference = Number(
    (amount - expectedAmount).toFixed(2),
  );

  // ---------------------------------
  // Actualizar caja
  // ---------------------------------

  cashRegister.closingAmount = Number(amount.toFixed(2));
  cashRegister.expectedAmount = expectedAmount;
  cashRegister.difference = difference;
  cashRegister.closedBy = userId || null;
  cashRegister.closedAt = new Date();
  cashRegister.status = "closed";

  await cashRegister.save();

  return {
    cashRegister,
    expectedAmount,
    difference,
  };
};

module.exports = {
  openCashRegister,
  getOpenCashRegister,
  getCashRegisters,
  addExpense,
  closeCashRegister,
};