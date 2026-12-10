const { createSale, getSales, getSaleById } = require("../services/saleService");

const createSaleController = async (req, res, next) => {
  try {
    const { client, employee, products, payments } = req.body || {};

    const result = await createSale({
      client,
      employee,
      products,
      payments,
    });

    return res.status(201).json({
      message: "Venta realizada con éxito.",
      sale: result.sale,
      change: result.change,
    });
  } catch (error) {
    console.error("Error al crear la venta:", error);

    next(error);
  }
};

const getSalesController = async (req, res, next) => {
  try {
    const sales = await getSales();
    return res.status(200).json({
      message: "Ventas recuperadas con éxito.",
      sales,
    });
  } catch (error) {
    next(error);
  }
};

const getSaleByIdController = async (req, res, next) => {
  try {
    const sale = await getSaleById(req.params.id);
    return res.status(200).json({
      message: "Venta recuperada con éxito.",
      sale,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSaleController,
  getSalesController,
  getSaleByIdController,
};
