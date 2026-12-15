const express = require("express");
const {
  getBankInfoController,
  createMercadoPagoPreferenceController,
  mercadoPagoWebhookController,
  syncMercadoPagoOrderController,
} = require("../controllers/PaymentController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

// Datos públicos para transferencia bancaria (leídos de variables de entorno)
router.get("/bank-info", getBankInfoController);

// Crear preferencia Checkout Pro de Mercado Pago para un pedido existente del cliente
router.post(
  "/mercadopago/preference",
  protect,
  authorizeRoles("client"),
  createMercadoPagoPreferenceController,
);

// Webhook servidor-a-servidor de Mercado Pago (verificado con firma HMAC + re-consulta API)
router.post("/mercadopago/webhook", mercadoPagoWebhookController);

// Sincronización servidor-a-servidor de estado de pago con Mercado Pago
router.post(
  "/mercadopago/sync/:orderId",
  protect,
  authorizeRoles("client", "manager", "admin"),
  syncMercadoPagoOrderController,
);

module.exports = router;
