const express = require("express");
const productRouter = express.Router();
const productController = require("../controllers/ProductController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

productRouter.get("/", productController.getProducts);
productRouter.get("/:id", productController.getProductById);

productRouter.post("/", protect, authorizeRoles("manager","admin"), productController.createProduct);
productRouter.put("/:id", protect, authorizeRoles("manager","admin"), productController.updateProduct);
productRouter.delete(
  "/:id",
  protect,
 authorizeRoles("manager","admin"),
  productController.deleteProduct,
);

module.exports = productRouter;
