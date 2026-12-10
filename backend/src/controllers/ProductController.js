const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");

const CATEGORY_POPULATE_FIELDS = "name image shortDescription subcategories";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ALLOWED_PRODUCT_FIELDS = [
  "barcode",
  "name",
  "shortDescription",
  "description",
  "price",
  "stock",
  "brand",
  "supplier",
  "category",
  "subcategory",
  "features",
  "images",
];

const pickProductFields = (body) => {
  const data = {};
  if (!body || typeof body !== "object") {
    return data;
  }

  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (
      Object.prototype.hasOwnProperty.call(body, field) &&
      body[field] !== undefined
    ) {
      data[field] = body[field];
    }
  }

  return data;
};

const resolveActiveCategory = async (categoryInput) => {
  if (categoryInput === null || categoryInput === "") {
    return null;
  }

  // Si llega un objeto poblado {_id}, extraer el _id
  const rawValue =
    typeof categoryInput === "object" && categoryInput._id
      ? categoryInput._id
      : categoryInput;

  if (mongoose.Types.ObjectId.isValid(rawValue)) {
    const byId = await Category.findOne({
      _id: rawValue,
      isDeleted: { $ne: true },
    });
    if (byId) {
      return byId;
    }
  }

  if (typeof rawValue === "string" && rawValue.trim()) {
    const trimmed = rawValue.trim();
    const byName = await Category.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, "i") },
      isDeleted: { $ne: true },
    });
    if (byName) {
      return byName;
    }
  }

  const error = new Error("La categoría especificada no existe o está eliminada.");
  error.status = 400;
  throw error;
};

const resolveSubcategory = (subcategoryInput, categoryDoc) => {
  if (
    subcategoryInput === undefined ||
    subcategoryInput === null ||
    subcategoryInput === ""
  ) {
    return null;
  }

  const rawValue =
    typeof subcategoryInput === "object" && subcategoryInput._id
      ? subcategoryInput._id
      : subcategoryInput;

  const allowedSubcategories = Array.isArray(categoryDoc?.subcategories)
    ? categoryDoc.subcategories
    : [];

  if (allowedSubcategories.length === 0) {
    const error = new Error(
      `La categoría "${categoryDoc?.name || ""}" no tiene subcategorías configuradas.`,
    );
    error.status = 400;
    throw error;
  }

  if (mongoose.Types.ObjectId.isValid(rawValue)) {
    const byId = allowedSubcategories.find(
      (sub) => sub?._id && String(sub._id) === String(rawValue),
    );
    if (byId) {
      return byId._id;
    }
  }

  if (typeof rawValue === "string" && rawValue.trim()) {
    const trimmed = rawValue.trim().toLowerCase();
    const byName = allowedSubcategories.find(
      (sub) => typeof sub?.name === "string" && sub.name.toLowerCase() === trimmed,
    );
    if (byName) {
      return byName._id;
    }
  }

  const error = new Error(
    `La subcategoría especificada no pertenece a la categoría "${categoryDoc?.name || ""}".`,
  );
  error.status = 400;
  throw error;
};

const createProduct = async (req, res, next) => {
  try {
    const productData = pickProductFields(req.body);

    // Validar que hay imágenes
    if (!productData.images || !Array.isArray(productData.images)) {
      return res.status(400).json({
        message: "Debe haber al menos una imagen.",
        details: "Las imágenes deben ser un array",
      });
    }

    if (productData.images.length === 0) {
      return res.status(400).json({
        message: "Debe haber al menos una imagen.",
        details: "El array de imágenes está vacío",
      });
    }

    // Validar estructura de imágenes
    const invalidImages = productData.images.filter(
      (img, idx) =>
        !(
          (typeof img === "object" && img.url && img.public_id) ||
          typeof img === "string"
        ) && `Imagen ${idx}: estructura inválida`,
    );

    if (invalidImages.length > 0) {
      return res.status(400).json({
        message: "Las imágenes deben tener formato válido (url y public_id).",
        details: "Cada imagen debe tener: url (string) y public_id (string)",
        received: productData.images,
      });
    }

    let resolvedCategory = null;
    if (productData.category !== undefined) {
      resolvedCategory = await resolveActiveCategory(productData.category);
      productData.category = resolvedCategory ? resolvedCategory._id : null;
    }

    if (productData.subcategory !== undefined) {
      productData.subcategory = resolveSubcategory(
        productData.subcategory,
        resolvedCategory,
      );
    }

    const createdProduct = await Product.create(productData);
    const product = await Product.findById(createdProduct._id).populate(
      "category",
      CATEGORY_POPULATE_FIELDS,
    );

    res.status(201).json({
      message: "Producto creado con éxito.",
      mensaje: "Producto creado con éxito.",
      product: product || createdProduct,
    });
  } catch (error) {
    console.error("❌ Error en createProduct:", error.message);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "El código de barra ya está en uso.",
        details: error.message,
      });
    }

    if (error.name === "ValidationError") {
      const messages = Object.entries(error.errors).map(
        ([field, err]) => `${field}: ${err.message}`,
      );
      return res.status(400).json({
        message: "Error de validación",
        details: messages,
      });
    }

    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const idProduct = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(idProduct)) {
      const error = new Error("ID de producto inválido.");
      error.status = 400;
      return next(error);
    }

    const updateData = pickProductFields(req.body);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No se proporcionaron campos válidos para actualizar.",
      });
    }

    let resolvedCategory = null;
    if (updateData.category !== undefined) {
      resolvedCategory = await resolveActiveCategory(updateData.category);
      updateData.category = resolvedCategory ? resolvedCategory._id : null;
    } else if (updateData.subcategory !== undefined) {
      const currentProduct = await Product.findOne({
        _id: idProduct,
        isDeleted: false,
      }).populate("category", CATEGORY_POPULATE_FIELDS);
      resolvedCategory = currentProduct?.category || null;
    }

    if (updateData.subcategory !== undefined) {
      updateData.subcategory = resolveSubcategory(
        updateData.subcategory,
        resolvedCategory,
      );
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: idProduct, isDeleted: false },
      updateData,
      { returnDocument: "after", runValidators: true },
    ).populate("category", CATEGORY_POPULATE_FIELDS);

    if (!updatedProduct) {
      const error = new Error("Producto no encontrado para actualizar.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Producto actualizado con éxito.",
      product: updatedProduct,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "El codigo de barra ya esta en uso" });
    }
    if (error.name === "ValidationError") {
      const messages = Object.entries(error.errors).map(
        ([field, err]) => `${field}: ${err.message}`,
      );
      return res.status(400).json({
        message: "Error de validación",
        details: messages,
      });
    }
    if (error.name === "CastError") {
      error.status = 400;
    }
    console.error("Error al actualizar el producto", error.message);
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const idProduct = req.params.id;
    const deletedProduct = await Product.findOneAndUpdate(
      { _id: idProduct, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!deletedProduct) {
      const error = new Error("Producto no encontrado o ya eliminado.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Producto eliminado con éxito",
      product: deletedProduct,
    });
  } catch (error) {
    console.error("Error al eliminar el producto:", error.message);

    if (error.name === "CastError") {
      error.status = 400;
    }
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isDeleted: false }).populate(
      "category",
      CATEGORY_POPULATE_FIELDS,
    );
    res
      .status(200)
      .json({ message: "Productos recuperados con éxito.", products });
  } catch (error) {
    console.error("Error al obtener productos:", error.message);
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error("ID de producto inválido.");
      error.status = 400;
      return next(error);
    }

    const product = await Product.findOne({
      _id: id,
      isDeleted: false,
    }).populate("category", CATEGORY_POPULATE_FIELDS);

    if (!product) {
      const error = new Error("Producto no encontrado.");
      error.status = 404;
      return next(error);
    }

    res
      .status(200)
      .json({ message: "Producto recuperado con éxito.", product });
  } catch (error) {
    console.error("Error al obtener el producto por ID:", error.message);

    if (error.name === "CastError") {
      error.status = 400;
    }

    next(error);
  }
};

module.exports = {
  createProduct,
  updateProduct,
  deleteProduct,
  getProducts,
  getProductById,
};
