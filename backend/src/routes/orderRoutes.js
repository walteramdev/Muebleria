const express = require("express");

const {
  createOrderController,
  confirmOrderController,
} = require("../controllers/OrderController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

// Crear pedido desde la web
router.post("/", protect,authorizeRoles("client") ,createOrderController);

// Confirmar pedido después de pago aprobado
router.post("/:orderId/confirm",protect,authorizeRoles("manager","admin"), confirmOrderController);

module.exports = router;
