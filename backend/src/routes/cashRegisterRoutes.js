const express = require("express");

const {
  openCashRegisterController,
  addExpenseController,
  getOpenCashRegisterController,
  getCashRegistersController,
  closeCashRegisterController,
} = require("../controllers/CashRegisterController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

router.get(
  "/",
  protect,
  authorizeRoles("manager", "admin"),
  getCashRegistersController,
);
router.post(
  "/open",
  protect,
  authorizeRoles("manager", "admin"),
  openCashRegisterController,
);
router.post(
  "/expense",
  protect,
  authorizeRoles("manager", "admin"),
  addExpenseController,
);
router.get(
  "/open",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  getOpenCashRegisterController,
);
router.post(
  "/close",
  protect,
  authorizeRoles("manager", "admin"),
  closeCashRegisterController,
);

module.exports = router;
