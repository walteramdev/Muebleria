const express = require("express");
const categoryRouter = express.Router();
const categoryController = require("../controllers/CategoryController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

categoryRouter.get("/", categoryController.getCategories);
categoryRouter.post("/", protect, authorizeRoles("manager","admin"), categoryController.createCategory);
categoryRouter.put("/:id", protect, authorizeRoles("manager","admin"), categoryController.updateCategory);
categoryRouter.delete("/:id", protect, authorizeRoles("manager","admin"), categoryController.deleteCategory);

module.exports = categoryRouter;
