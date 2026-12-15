const {
  getBankTransferInfo,
  createMercadoPagoPreference,
  handleMercadoPagoWebhook,
  syncMercadoPagoOrderPayment,
} = require("../services/paymentService");

const getBankInfoController = (req, res) => {
  const bankInfo = getBankTransferInfo();
  return res.status(200).json({
    message: "Datos bancarios recuperados con éxito.",
    bankInfo,
  });
};

const createMercadoPagoPreferenceController = async (req, res, next) => {
  try {
    const { orderId } = req.body || {};
    const preference = await createMercadoPagoPreference({
      orderId,
      userId: req.user?.id,
    });

    return res.status(200).json({
      message: "Preferencia de pago generada correctamente.",
      ...preference,
    });
  } catch (error) {
    next(error);
  }
};

const mercadoPagoWebhookController = async (req, res, next) => {
  try {
    const result = await handleMercadoPagoWebhook({
      headers: req.headers,
      query: req.query,
      body: req.body,
    });

    return res.status(200).json(result);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        received: true,
        idempotent: true,
        reason: "duplicate_provider_payment_id",
      });
    }
    next(error);
  }
};

const syncMercadoPagoOrderController = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const result = await syncMercadoPagoOrderPayment({
      orderId,
      userId: req.user?.id,
      role: req.user?.role,
    });

    return res.status(200).json({
      message: result.synced
        ? "Estado del pago sincronizado con Mercado Pago."
        : "Todavía no se registró ningún pago para este pedido en Mercado Pago.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBankInfoController,
  createMercadoPagoPreferenceController,
  mercadoPagoWebhookController,
  syncMercadoPagoOrderController,
};
