const {
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  updateOrderPaymentStatus,
  submitTransferReceipt,
  cancelOrder,
} = require("../services/orderService");

/**
 * Listar pedidos (manager/admin: todos; client: propios).
 */
const getOrdersController = async (req, res, next) => {
  try {
    const orders = await getOrders({
      userId: req.user?.id,
      role: req.user?.role,
    });

    return res.status(200).json({
      message: "Pedidos recuperados con éxito.",
      orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener un pedido por ID.
 */
const getOrderByIdController = async (req, res, next) => {
  try {
    const order = await getOrderById({
      orderId: req.params.orderId,
      userId: req.user?.id,
      role: req.user?.role,
    });

    return res.status(200).json({
      message: "Pedido recuperado con éxito.",
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Crear un pedido desde la web.
 */
const createOrderController = async (req, res, next) => {
  try {
    const { products, paymentMethod } = req.body || {};

    const order = await createOrder({
      userId: req.user?.id,
      products,
      paymentMethod,
    });

    return res.status(201).json({
      message: "Pedido creado correctamente.",
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar estado de pago de un pedido (aprobación manual por staff).
 */
const updateOrderPaymentController = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body || {};

    const order = await updateOrderPaymentStatus(orderId, status);

    return res.status(200).json({
      message: "Estado de pago actualizado correctamente.",
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Confirmar un pedido después de que el pago
 * haya sido aprobado.
 */
const confirmOrderController = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { employeeId } = req.body || {};

    const { order, sale } = await confirmOrder(orderId, employeeId);

    return res.status(200).json({
      message: "Pedido confirmado correctamente.",
      order,
      sale,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Adjuntar comprobante / referencia de transferencia bancaria (solo cliente dueño).
 */
const submitTransferReceiptController = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { receiptReference, receiptUrl, receiptPublicId } = req.body || {};

    const order = await submitTransferReceipt({
      orderId,
      userId: req.user?.id,
      receiptReference,
      receiptUrl,
      receiptPublicId,
    });

    return res.status(200).json({
      message:
        "Comprobante registrado correctamente. Quedará en revisión hasta confirmar la acreditación.",
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancelar un pedido pendiente (cliente dueño si no fue pagado, o manager/admin).
 */
const cancelOrderController = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const order = await cancelOrder({
      orderId,
      userId: req.user?.id,
      role: req.user?.role,
    });

    return res.status(200).json({
      message: "Pedido cancelado correctamente.",
      order,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOrdersController,
  getOrderByIdController,
  createOrderController,
  updateOrderPaymentController,
  confirmOrderController,
  submitTransferReceiptController,
  cancelOrderController,
};