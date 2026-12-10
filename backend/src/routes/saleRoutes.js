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
