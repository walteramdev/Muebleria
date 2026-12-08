const express = require("express");
const {
  createSaleController,
  getSalesController,
  getSaleByIdController,
} = require("../controllers/SaleController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

router.get(
  "/",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  getSalesController,
);
router.get(
  "/:id",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  getSaleByIdController,
);
router.post(
  "/",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  createSaleController,
);

module.exports = router;

// const express = require("express");
// const saleRouter = express.Router();
// const saleController = require("../controllers/SalesController");
// // const verifytoken = require("../middleware/authMiddleware");

// saleRouter.get("/", saleController.getSales);
// saleRouter.get("/:id", saleController.getSaleById);
// saleRouter.post("/", saleController.createSale);
// saleRouter.put("/:id", saleController.updateSale);
// saleRouter.delete("/:id", saleController.deleteSale);

// module.exports = saleRouter;
