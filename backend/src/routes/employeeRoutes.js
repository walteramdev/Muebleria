const express = require("express");
const employeeRouter = express.Router();
const employeeController = require("../controllers/EmployeeController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

employeeRouter.get(
  "/",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  employeeController.getEmployees,
);
employeeRouter.get(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.getEmployeeById,
);

employeeRouter.post(
  "/",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.createEmployee,
);
employeeRouter.put(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.updateEmployee,
);
employeeRouter.delete(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.deleteEmployee,
);

employeeRouter.put(
  "/:id/activate",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.activateEmployee,
);
employeeRouter.put(
  "/:id/deactivate",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.deactivateEmployee,
);
employeeRouter.put(
  "/:id/suspend",
  protect,
  authorizeRoles("manager", "admin"),
  employeeController.suspendEmployee,
);

module.exports = employeeRouter;
