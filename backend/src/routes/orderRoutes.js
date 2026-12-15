const express = require("express");

const {
  getOrdersController,
  getOrderByIdController,
  createOrderController,
  updateOrderPaymentController,
  confirmOrderController,
  submitTransferReceiptController,
  cancelOrderController,
} = require("../controllers/OrderController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

// Listar pedidos (staff: todos; client: propios)
router.get(
  "/",
  protect,
  authorizeRoles("client", "manager", "admin"),
  getOrdersController,
);

// Ver pedido por ID
router.get(
  "/:orderId",
  protect,
  authorizeRoles("client", "manager", "admin"),
  getOrderByIdController,
);

// Crear pedido desde la web
router.post("/", protect, authorizeRoles("client"), createOrderController);

// Aprobar o actualizar estado de pago de un pedido
router.patch(
  "/:orderId/payment",
  protect,
  authorizeRoles("manager", "admin"),
  updateOrderPaymentController,
);

// Confirmar pedido después de pago aprobado
router.post(
  "/:orderId/confirm",
  protect,
  authorizeRoles("manager", "admin"),
  confirmOrderController,
);

// Adjuntar comprobante / referencia de transferencia (solo cliente dueño)
router.post(
  "/:orderId/transfer-receipt",
  protect,
  authorizeRoles("client"),
  submitTransferReceiptController,
);

// Cancelar pedido pendiente (cliente dueño o manager/admin)
router.patch(
  "/:orderId/cancel",
  protect,
  authorizeRoles("client", "manager", "admin"),
  cancelOrderController,
);

module.exports = router;
