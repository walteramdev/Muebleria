const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeSubcategories = (input) => {
  if (input === undefined) return undefined;
  if (input === null || input === "") return [];

  const rawList = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(",")
      : null;

  if (!rawList) {
    const error = new Error(
      "Las subcategorías deben enviarse como una lista o texto separado por comas.",
    );
    error.status = 400;
    throw error;
  }

  const seenNames = new Set();
  const normalized = [];

  for (const item of rawList) {
    let rawName = "";
    let rawId = null;

    if (typeof item === "string") {
      rawName = item;
    } else if (item && typeof item === "object") {
      rawName = typeof item.name === "string" ? item.name : "";
      if (item._id && mongoose.Types.ObjectId.isValid(item._id)) {
        rawId = item._id;
      }
    } else {
      continue;
    }

    const cleaned = rawName.trim();
    if (!cleaned) continue;

    const key = cleaned.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    normalized.push(rawId ? { _id: rawId, name: cleaned } : { name: cleaned });
  }

  return normalized;
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isDeleted: { $ne: true } }).sort({
      createdAt: -1,
    });
    res.status(200).json({ categories });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, image, shortDescription, subcategories } = req.body || {};

    if (!name || typeof name !== "string" || !name.trim()) {
      const message = "El nombre de la categoría es obligatorio.";
      return res.status(400).json({ message, error: message });
    }

    const normalizedShortDescription =
      typeof shortDescription === "string" ? shortDescription.trim() : "";
    const normalizedSubcategories = normalizeSubcategories(subcategories) ?? [];

    const escapedName = escapeRegex(name.trim());
    const existingCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${escapedName}$`, "i") },
    });

    if (existingCategory) {
      if (existingCategory.isDeleted) {
        existingCategory.isDeleted = false;
        existingCategory.deletedAt = null;
        if (image !== undefined) {
          existingCategory.image = image;
        }
        if (shortDescription !== undefined) {
          existingCategory.shortDescription = normalizedShortDescription;
        }
        if (subcategories !== undefined) {
          existingCategory.subcategories = normalizedSubcategories;
        }
        await existingCategory.save();
        return res.status(201).json({
          message: "Categoría reactivada con éxito.",
          category: existingCategory,
        });
      }

      const message = "Ya existe una categoría con ese nombre.";
      return res.status(400).json({ message, error: message });
    }

    const category = await Category.create({
      name: name.trim(),
      image: image || "",
      shortDescription: normalizedShortDescription,
      subcategories: normalizedSubcategories,
    });

    res.status(201).json({
      message: "Categoría creada con éxito.",
      category,
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, image, shortDescription, subcategories } = req.body || {};

    const category = await Category.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });
    if (!category) {
      const message = "Categoría no encontrada.";
      return res.status(404).json({ message, error: message });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        const message = "El nombre de la categoría es obligatorio.";
        return res.status(400).json({ message, error: message });
      }

      const escapedName = escapeRegex(name.trim());
      const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${escapedName}$`, "i") },
        _id: { $ne: id },
        isDeleted: { $ne: true },
      });
      if (existingCategory) {
        const message = "Ya existe otra categoría con ese nombre.";
        return res.status(400).json({ message, error: message });
      }
      category.name = name.trim();
    }

    if (image !== undefined) {
      category.image = image;
    }

    if (shortDescription !== undefined) {
      category.shortDescription =
        typeof shortDescription === "string" ? shortDescription.trim() : "";
    }

    if (subcategories !== undefined) {
      const normalizedSubcategories = normalizeSubcategories(subcategories);
      const existingSubIds = (category.subcategories || [])
        .map((s) => (s?._id ? String(s._id) : null))
        .filter(Boolean);
      const keptSubIds = new Set(
        normalizedSubcategories
          .map((s) => (s._id ? String(s._id) : null))
          .filter(Boolean),
      );
      const removedSubIds = existingSubIds.filter((subId) => !keptSubIds.has(subId));

      if (removedSubIds.length > 0) {
        const activeUsingRemoved = await Product.countDocuments({
          isDeleted: false,
          category: category._id,
          subcategory: { $in: removedSubIds },
        });

        if (activeUsingRemoved > 0) {
          const message = `No se puede eliminar una subcategoría que tiene ${activeUsingRemoved} producto(s) activo(s) asociado(s).`;
          return res.status(409).json({ message, error: message });
        }
      }

      category.subcategories = normalizedSubcategories;
    }

    await category.save();

    res.status(200).json({
      message: "Categoría actualizada con éxito.",
      category,
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await Category.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!category) {
      const message = "Categoría no encontrada o ya eliminada.";
      return res.status(404).json({ message, error: message });
    }

    const activeProductsCount = await Product.countDocuments({
      isDeleted: false,
      category: category._id,
    });

    if (activeProductsCount > 0) {
      const message = `No se puede eliminar la categoría "${category.name}" porque tiene ${activeProductsCount} producto(s) activo(s) asociado(s).`;
      return res.status(409).json({ message, error: message });
    }

    category.isDeleted = true;
    category.deletedAt = new Date();
    await category.save();

    res.status(200).json({ message: "Categoría eliminada con éxito." });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
