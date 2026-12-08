const mongoose = require("mongoose");
const Sale = require("../models/Sale");
const Employee = require("../models/Employee");
const Client = require("../models/Client");
const CashRegister = require("../models/CashRegister");
const { processProducts, decreaseStock } = require("./inventoryService");

const generateInvoiceNumber = () => {
  return `FAC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

/**
 * Crea una venta de mostrador.
 *
 * Flujo:
 * 1. Valida los datos básicos.
 * 2. Inicia una transacción.
 * 3. Comprueba que exista una caja abierta.
 * 4. Procesa productos.
 * 5. Comprueba stock.
 * 6. Calcula subtotales y total.
 * 7. Descuenta stock.
 * 8. Crea la Sale.
 * 9. Registra los movimientos en la caja.
 * 10. Confirma la transacción.
 *
 * No utiliza Order.
 */
const createSale = async ({ client = null, employee, products, payments }) => {
  // ---------------------------------
  // Validar empleado
  // ---------------------------------

  if (!employee || !mongoose.Types.ObjectId.isValid(employee)) {
    const error = new Error("Empleado inválido.");
    error.status = 400;
    throw error;
  }

  // ---------------------------------
  // Validar cliente
  // ---------------------------------

  if (client !== null) {
    if (!mongoose.Types.ObjectId.isValid(client)) {
      const error = new Error("Cliente inválido.");
      error.status = 400;
      throw error;
    }
  }

  // ---------------------------------
  // Validar productos
  // ---------------------------------

  if (!Array.isArray(products) || products.length === 0) {
    const error = new Error("La venta debe tener al menos un producto.");

    error.status = 400;
    throw error;
  }

  // ---------------------------------
  // Validar pagos
  // ---------------------------------

  if (!Array.isArray(payments) || payments.length === 0) {
    const error = new Error("Debe haber al menos un método de pago.");

    error.status = 400;
    throw error;
  }

  const allowedPaymentMethods = ["cash", "card", "transfer"];
  const normalizedPayments = [];

  for (const payment of payments) {
    if (!payment || typeof payment !== "object") {
      const error = new Error("Formato de pago inválido.");
      error.status = 400;
      throw error;
    }

    if (!allowedPaymentMethods.includes(payment.method)) {
      const error = new Error(`Método de pago inválido: ${payment.method}`);

      error.status = 400;
      throw error;
    }

    if (
      payment.amount === "" ||
      payment.amount === null ||
      payment.amount === undefined ||
      typeof payment.amount === "boolean"
    ) {
      const error = new Error(
        "Los montos de pago deben ser números válidos mayores a 0.",
      );
      error.status = 400;
      throw error;
    }

    const amount = Number(payment.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      const error = new Error(
        "Los montos de pago deben ser números válidos mayores a 0.",
      );

      error.status = 400;
      throw error;
    }

    normalizedPayments.push({
      method: payment.method,
      amount: Number(amount.toFixed(2)),
    });
  }

  // ---------------------------------
  // Iniciar transacción
  // ---------------------------------

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // ---------------------------------
    // Verificar empleado activo (y cliente si se envió)
    // ---------------------------------

    const employeeDoc = await Employee.findOne({
      _id: employee,
      isDeleted: false,
      status: "active",
    }).session(session);

    if (!employeeDoc) {
      const error = new Error("Empleado no encontrado o inactivo.");
      error.status = 404;
      throw error;
    }

    if (client !== null) {
      const clientDoc = await Client.findOne({
        _id: client,
        isDeleted: false,
      }).session(session);

      if (!clientDoc) {
        const error = new Error("Cliente no encontrado.");
        error.status = 404;
        throw error;
      }
    }

    // ---------------------------------
    // Comprobar caja abierta
    // ---------------------------------

    const cashRegister = await CashRegister.findOne({
      status: "open",
    }).session(session);

    if (!cashRegister) {
      const error = new Error(
        "No hay una caja abierta. Debe abrir una caja antes de realizar una venta.",
      );

      error.status = 400;
      throw error;
    }

    // ---------------------------------
    // Procesar productos
    // ---------------------------------

    const {
      products: processedProducts,
      subtotal,
      totalDiscount,
      total,
    } = await processProducts({
      products,
      session,
    });

    // ---------------------------------
    // Calcular totales pagados y validar sobrepago no-efectivo
    // ---------------------------------

    const totalPaid = Number(
      normalizedPayments.reduce((acc, p) => acc + p.amount, 0).toFixed(2),
    );

    const nonCashPaid = Number(
      normalizedPayments
        .filter((p) => p.method !== "cash")
        .reduce((acc, p) => acc + p.amount, 0)
        .toFixed(2),
    );

    if (nonCashPaid > total) {
      const error = new Error(
        "Los pagos con tarjeta o transferencia no pueden superar el total de la venta.",
      );
      error.status = 400;
      throw error;
    }

    if (totalPaid < total) {
      const error = new Error("El monto pagado es insuficiente.");

      error.status = 400;
      throw error;
    }

    // ---------------------------------
    // Calcular vuelto (solo proviene del efectivo)
    // ---------------------------------

    const change = Number(Math.max(0, totalPaid - total).toFixed(2));

    // ---------------------------------
    // Descontar stock
    // ---------------------------------

    await decreaseStock(processedProducts, session);

    // ---------------------------------
    // Generar factura
    // ---------------------------------

    const invoiceNumber = generateInvoiceNumber();

    // ---------------------------------
    // Crear Sale
    // ---------------------------------

    const sale = await Sale.create(
      [
        {
          invoiceNumber,
          client,
          employee,
          order: null,
          products: processedProducts,
          subtotal,
          totalDiscount,
          total,
          payments: normalizedPayments,
          change,
          status: "completed",
        },
      ],
      {
        session,
      },
    );

    // ---------------------------------
    // Registrar movimientos en caja (efectivo neto descontando vuelto)
    // ---------------------------------

    let remainingChange = change;

    for (const payment of normalizedPayments) {
      let movementAmount = payment.amount;

      if (payment.method === "cash" && remainingChange > 0) {
        const deducted = Math.min(movementAmount, remainingChange);
        movementAmount = Number((movementAmount - deducted).toFixed(2));
        remainingChange = Number((remainingChange - deducted).toFixed(2));
      }

      if (movementAmount > 0) {
        cashRegister.movements.push({
          type: "sale",
          amount: movementAmount,
          method: payment.method,
          reference: invoiceNumber,
        });
      }
    }

    await cashRegister.save({
      session,
    });

    // ---------------------------------
    // Confirmar transacción
    // ---------------------------------

    await session.commitTransaction();

    return {
      sale: sale[0],
      change,
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};

const getSales = async () => {
  const sales = await Sale.find()
    .sort({ createdAt: -1 })
    .populate("client", "firstName lastName nationalId")
    .populate("employee", "firstName lastName nationalId")
    .populate("order", "orderNumber status");

  return sales;
};

const getSaleById = async (saleId) => {
  if (!saleId || !mongoose.Types.ObjectId.isValid(saleId)) {
    const error = new Error("ID de venta inválido.");
    error.status = 400;
    throw error;
  }

  const sale = await Sale.findById(saleId)
    .populate("client", "firstName lastName nationalId")
    .populate("employee", "firstName lastName nationalId")
    .populate("order", "orderNumber status");

  if (!sale) {
    const error = new Error("Venta no encontrada.");
    error.status = 404;
    throw error;
  }

  return sale;
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
};
