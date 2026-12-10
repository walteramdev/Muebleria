const express = require("express");
const clientRouter = express.Router();
const clientController = require("../controllers/ClientController");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

clientRouter.get(
  "/",
  protect,
  authorizeRoles("employee", "manager", "admin"),
  clientController.getClients,
);
clientRouter.get("/me", protect, clientController.getMyClientProfile);
clientRouter.get("/:id", protect, clientController.getClientById);

clientRouter.post("/", protect, clientController.createClient);
clientRouter.put("/:id/profile", protect, clientController.updateClientProfile);

clientRouter.put(
  "/:id/administrative",
  protect,
  authorizeRoles("manager", "admin"),
  clientController.updateClientAdministrativeData,
);

clientRouter.delete(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  clientController.deleteClient,
);

clientRouter.put(
  "/:id/activate",
  protect,
  authorizeRoles("manager", "admin"),
  clientController.activateClient,
);
clientRouter.put(
  "/:id/deactivate",
  protect,
  authorizeRoles("manager", "admin"),
  clientController.deactivateClient,
);
clientRouter.put(
  "/:id/suspend",
  protect,
  authorizeRoles("manager", "admin"),
  clientController.suspendClient,
);

module.exports = clientRouter;
