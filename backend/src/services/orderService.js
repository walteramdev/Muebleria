const mongoose = require("mongoose");
const Order = require("../models/Order");
const Client = require("../models/Client");
const Employee = require("../models/Employee");
const CashRegister = require("../models/CashRegister");
// console.log("Order paths:", Object.keys(Order.schema.paths));
// console.log(JSON.stringify(Order.schema.obj, null, 2));
// console.log("ORDER SCHEMA:");
// console.log(Order.schema.path("subtotal"));
// console.log("PRODUCT SUBTOTAL SCHEMA:");
// console.log(Order.schema.path("products.subtotal"));

const Sale = require("../models/Sale");
const { processProducts, decreaseStock } = require("./inventoryService");

const generateOrderNumber = () => {
  return `PED-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

const generateInvoiceNumber = () => {
  return `FAC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

/**
 * Crea un pedido web.
 *
 * En esta etapa:
 * - Se valida el cliente.
 * - Se procesan los productos.
 * - Se captura el precio y descuento actuales.
 * - Se calcula el total.
 * - Se crea el Order.
 *
 * NO se descuenta stock.
 * El stock se descuenta al confirmar el pedido,
 * después de que el pago haya sido aprobado.
 */
const createOrder = async ({ userId, products, paymentMethod }) => {
  // ---------------------------------
  // Validar y resolver cliente desde el usuario autenticado
  // ---------------------------------

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    const error = new Error("Usuario autenticado inválido.");
    error.status = 401;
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

  // ---------------------------------
  // Validar productos
  // ---------------------------------

  if (!Array.isArray(products) || products.length === 0) {
    const error = new Error("El pedido debe tener al menos un producto.");

    error.status = 400;
    throw error;
  }

  // Bloquear auto-descuentos enviados desde el cliente web
  const sanitizedProducts = products.map((item) => {
    if (!item || typeof item !== "object") {
      const error = new Error("Formato de producto inválido.");
      error.status = 400;
      throw error;
    }

    return {
      product: item.product,
      quantity: item.quantity,
      discount: 0,
      discountType: "fixed",
    };
  });

  // ---------------------------------
  // Validar método de pago
  // ---------------------------------

  const allowedPaymentMethods = ["cash", "card", "transfer"];

  if (!allowedPaymentMethods.includes(paymentMethod)) {
    const error = new Error("Método de pago inválido.");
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
    products: sanitizedProducts,
  });

  // ---------------------------------
  // Generar número de pedido
  // ---------------------------------
  // console.log("PROCESSED PRODUCTS:");
  // console.log(JSON.stringify(processedProducts, null, 2));

  // console.log("TOTAL:");
  // console.log(total);
  const orderNumber = generateOrderNumber();

  // ---------------------------------
  // Crear Order
  // ---------------------------------
  // console.log(
  //   "¿Tiene subtotal el primer producto?",
  //   processedProducts[0]?.subtotal,
  // );
  // console.log("Processed products:", processedProducts);
  const order = await Order.create({
    orderNumber,
    client: clientDoc._id,
    products: processedProducts,
    subtotal,
    totalDiscount,
    total,
    status: "pending",

    payment: {
      method: paymentMethod,
      status: "pending",
      amount: total,
    },
  });

  return order;
};

/**
 * Confirma un pedido después de que el pago
 * haya sido aprobado.
 *
 * Esta operación se realiza dentro de una
 * transacción MongoDB.
 */

const confirmOrder = async (orderId, employeeId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    const error = new Error("ID de pedido inválido.");
    error.status = 400;
    throw error;
  }

  if (!employeeId || !mongoose.Types.ObjectId.isValid(employeeId)) {
    const error = new Error("Empleado inválido.");
    error.status = 400;
    throw error;
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // ---------------------------------
    // Verificar empleado activo
    // ---------------------------------

    const employee = await Employee.findOne({
      _id: employeeId,
      isDeleted: false,
      status: "active",
    }).session(session);

    if (!employee) {
      const error = new Error("Empleado no encontrado o inactivo.");
      error.status = 404;
      throw error;
    }

    // ---------------------------------
    // Obtener Order
    // ---------------------------------

    const order = await Order.findById(orderId).session(session);

    if (!order) {
      const error = new Error("Pedido no encontrado.");
      error.status = 404;
      throw error;
    }

    // ---------------------------------
    // Verificar estado
    // ---------------------------------

    if (order.status !== "pending") {
      const error = new Error(
        "El pedido no puede ser confirmado porque no está pendiente.",
      );

      error.status = 400;
      throw error;
    }

    // ---------------------------------
    // Verificar pago
    // ---------------------------------

    if (order.payment.status !== "paid") {
      const error = new Error(
        "El pedido no puede ser confirmado porque el pago no está aprobado.",
      );

      error.status = 400;
      throw error;
    }

    // ---------------------------------
    // Verificar caja abierta si el pago es en efectivo
    // ---------------------------------

    let cashRegister = null;
    if (order.payment.method === "cash") {
      cashRegister = await CashRegister.findOne({ status: "open" }).session(
        session,
      );

      if (!cashRegister) {
        const error = new Error(
          "No hay una caja abierta. Debe abrir una caja para confirmar pedidos en efectivo.",
        );
        error.status = 400;
        throw error;
      }
    }

    // ---------------------------------
    // Descontar stock
    // ---------------------------------

    await decreaseStock(order.products, session);

    // ---------------------------------
    // Crear Sale
    // ---------------------------------

    const invoiceNumber = generateInvoiceNumber();

    const sale = await Sale.create(
      [
        {
          invoiceNumber,

          client: order.client,

          employee: employeeId,

          order: order._id,

          products: order.products,

          subtotal: order.subtotal,

          totalDiscount: order.totalDiscount,

          total: order.total,

          payments: [
            {
              method: order.payment.method,
              amount: order.payment.amount,
            },
          ],

          change: 0,

          status: "completed",
        },
      ],
      { session },
    );

    if (cashRegister) {
      cashRegister.movements.push({
        type: "sale",
        amount: Number(order.total),
        method: "cash",
        reference: invoiceNumber,
      });

      await cashRegister.save({ session });
    }

    // ---------------------------------
    // Actualizar Order
    // ---------------------------------

    order.status = "confirmed";
    order.sale = sale[0]._id;

    await order.save({ session });

    // ---------------------------------
    // Confirmar transacción
    // ---------------------------------

    await session.commitTransaction();

    return {
      order,
      sale: sale[0],
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};

const getOrders = async ({ userId, role }) => {
  if (role === "manager" || role === "admin") {
    return Order.find()
      .sort({ createdAt: -1 })
      .populate("client", "firstName lastName nationalId")
      .populate("sale", "invoiceNumber total status");
  }

  const clientDoc = await Client.findOne({ user: userId, isDeleted: false });
  if (!clientDoc) {
    return [];
  }

  return Order.find({ client: clientDoc._id })
    .sort({ createdAt: -1 })
    .populate("client", "firstName lastName nationalId")
    .populate("sale", "invoiceNumber total status");
};

const getOrderById = async ({ orderId, userId, role }) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    const error = new Error("ID de pedido inválido.");
    error.status = 400;
    throw error;
  }

  const order = await Order.findById(orderId)
    .populate("client", "firstName lastName nationalId user")
    .populate("sale", "invoiceNumber total status");

  if (!order) {
    const error = new Error("Pedido no encontrado.");
    error.status = 404;
    throw error;
  }

  if (role === "client" && String(order.client?.user) !== String(userId)) {
    const error = new Error("No tenés permisos para ver este pedido.");
    error.status = 403;
    throw error;
  }

  return order;
};

const updateOrderPaymentStatus = async (orderId, paymentStatus) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    const error = new Error("ID de pedido inválido.");
    error.status = 400;
    throw error;
  }

  const allowedPaymentStatuses = ["paid", "failed", "refunded"];
  if (!allowedPaymentStatuses.includes(paymentStatus)) {
    const error = new Error(
      "Estado de pago inválido. Valores permitidos: paid, failed, refunded.",
    );
    error.status = 400;
    throw error;
  }

  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Pedido no encontrado.");
    error.status = 404;
    throw error;
  }

  if (order.status !== "pending") {
    const error = new Error(
      "Solo se puede actualizar el pago de pedidos pendientes.",
    );
    error.status = 400;
    throw error;
  }

  order.payment.status = paymentStatus;
  await order.save();

  return order;
};

module.exports = {
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  updateOrderPaymentStatus,
};
