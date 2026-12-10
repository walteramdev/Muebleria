const express = require("express");
const usersRouter = express.Router();
const userController = require("../controllers/UserController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

usersRouter.post("/register", userController.registerUser);
usersRouter.post("/login", userController.loginUser);
usersRouter.post("/logout", userController.logoutUser);

usersRouter.get("/profile", protect, userController.getUserProfile);
usersRouter.get("/check-session", protect, userController.checkSession);

usersRouter.get(
  "/",
  protect,
  authorizeRoles("manager", "admin"),
  userController.getUsers,
);
usersRouter.post(
  "/",
  protect,
  authorizeRoles("manager", "admin"),
  userController.createUserByStaff,
);

usersRouter.put(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  userController.updateUser,
);
usersRouter.patch(
  "/:id/role",
  protect,
  authorizeRoles("admin"),
  userController.updateUserRole,
);
usersRouter.delete(
  "/:id",
  protect,
  authorizeRoles("manager", "admin"),
  userController.softDeleteUser,
);
usersRouter.patch(
  "/:id/restore",
  protect,
  authorizeRoles("admin"),
  userController.restoreUser,
);

module.exports = usersRouter;
