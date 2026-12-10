/**
 * Migración idempotente:
 * 1) Convierte Category.subcategories de [String] a [{ _id: ObjectId, name: String }]
 * 2) Convierte Product.category de String a ObjectId (ref Category)
 * 3) Convierte Product.subcategory de String a ObjectId (ref al subdocumento de Category.subcategories) o null
 *
 * Uso:
 *   node scripts/migrateProductCategories.js            # Solo lectura (--dry-run)
 *   node scripts/migrateProductCategories.js --apply    # Aplica cambios en MongoDB
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../src/models/Category");
const Product = require("../src/models/Product");

const applyChanges = process.argv.includes("--apply");

const run = async () => {
  if (!process.env.DB_URI) {
    console.error("Falta DB_URI en el entorno.");
    process.exit(1);
  }

  await mongoose.connect(process.env.DB_URI);
  console.log(
    applyChanges
      ? "Modo --apply: se escribirán cambios en MongoDB."
      : "Modo --dry-run (solo lectura): no se modificará ningún documento.",
  );

  try {
    const categories = await Category.collection.find({}).toArray();
    const activeByName = new Map();
    const anyByName = new Map();
    const categoryById = new Map();

    const categorySummary = {
      total: categories.length,
      subcategoriesConverted: 0,
      alreadyStructured: 0,
    };

    for (const cat of categories) {
      const rawSubs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
      const seen = new Set();
      const migratedSubs = [];
      let needsSubMigration = !Array.isArray(cat.subcategories);

      for (const item of rawSubs) {
        if (typeof item === "string") {
          const cleaned = item.trim();
          if (!cleaned) {
            needsSubMigration = true;
            continue;
          }
          const key = cleaned.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            migratedSubs.push({
              _id: new mongoose.Types.ObjectId(),
              name: cleaned,
            });
          }
          needsSubMigration = true;
        } else if (item && typeof item === "object" && typeof item.name === "string") {
          const cleaned = item.name.trim();
          if (!cleaned) {
            needsSubMigration = true;
            continue;
          }
          const key = cleaned.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            const hasValidId = item._id instanceof mongoose.Types.ObjectId;
            if (!hasValidId) needsSubMigration = true;
            migratedSubs.push({
              _id: hasValidId ? item._id : new mongoose.Types.ObjectId(),
              name: cleaned,
            });
          }
        } else {
          needsSubMigration = true;
        }
      }

      const catUpdates = {};
      if (cat.shortDescription === undefined) catUpdates.shortDescription = "";
      if (needsSubMigration) {
        catUpdates.subcategories = migratedSubs;
        categorySummary.subcategoriesConverted += 1;
      } else {
        categorySummary.alreadyStructured += 1;
      }

      if (Object.keys(catUpdates).length > 0 && applyChanges) {
        await Category.collection.updateOne(
          { _id: cat._id },
          { $set: catUpdates },
        );
      }

      const effectiveCat = { ...cat, subcategories: migratedSubs };
      categoryById.set(String(cat._id), effectiveCat);

      const key = String(cat.name || "").trim().toLowerCase();
      if (key) {
        if (!cat.isDeleted && !activeByName.has(key)) {
          activeByName.set(key, effectiveCat);
        }
        if (!anyByName.has(key)) {
          anyByName.set(key, effectiveCat);
        }
      }
    }

    const products = await Product.collection.find({}).toArray();
    const productSummary = {
      total: products.length,
      categoryAlreadyObjectId: 0,
      categoryConverted: 0,
      categoryEmptyOrNull: 0,
      categoryUnmatched: [],
      subcategoryAlreadyObjectIdOrNull: 0,
      subcategoryConverted: 0,
      subcategoryClearedEmpty: 0,
      subcategoryUnmatched: [],
    };

    for (const prod of products) {
      const updates = {};
      let resolvedCategoryId = null;
      const currentCategory = prod.category;

      if (
        currentCategory === null ||
        currentCategory === undefined ||
        currentCategory === ""
      ) {
        productSummary.categoryEmptyOrNull += 1;
        if (currentCategory === "") {
          updates.category = null;
        }
      } else if (currentCategory instanceof mongoose.Types.ObjectId) {
        productSummary.categoryAlreadyObjectId += 1;
        resolvedCategoryId = currentCategory;
      } else if (typeof currentCategory === "string") {
        const trimmed = currentCategory.trim();

        if (mongoose.Types.ObjectId.isValid(trimmed)) {
          resolvedCategoryId = new mongoose.Types.ObjectId(trimmed);
          updates.category = resolvedCategoryId;
          productSummary.categoryConverted += 1;
        } else {
          const match =
            activeByName.get(trimmed.toLowerCase()) ||
            anyByName.get(trimmed.toLowerCase());

          if (match) {
            resolvedCategoryId = match._id;
            updates.category = match._id;
            productSummary.categoryConverted += 1;
          } else {
            productSummary.categoryUnmatched.push({
              productId: String(prod._id),
              name: prod.name,
              category: currentCategory,
            });
          }
        }
      }

      // Migrar Product.subcategory
      const currentSub = prod.subcategory;
      if (currentSub === null || currentSub === undefined) {
        productSummary.subcategoryAlreadyObjectIdOrNull += 1;
        if (currentSub === undefined) {
          updates.subcategory = null;
        }
      } else if (currentSub === "") {
        productSummary.subcategoryClearedEmpty += 1;
        updates.subcategory = null;
      } else if (currentSub instanceof mongoose.Types.ObjectId) {
        productSummary.subcategoryAlreadyObjectIdOrNull += 1;
      } else if (typeof currentSub === "string") {
        const trimmedSub = currentSub.trim();
        const catDoc = resolvedCategoryId
          ? categoryById.get(String(resolvedCategoryId))
          : null;
        const subList = catDoc?.subcategories || [];

        if (mongoose.Types.ObjectId.isValid(trimmedSub)) {
          updates.subcategory = new mongoose.Types.ObjectId(trimmedSub);
          productSummary.subcategoryConverted += 1;
        } else {
          const matchedSub = subList.find(
            (s) => s.name.toLowerCase() === trimmedSub.toLowerCase(),
          );
          if (matchedSub) {
            updates.subcategory = matchedSub._id;
            productSummary.subcategoryConverted += 1;
          } else {
            productSummary.subcategoryUnmatched.push({
              productId: String(prod._id),
              name: prod.name,
              subcategory: currentSub,
            });
          }
        }
      }

      if (Object.keys(updates).length > 0 && applyChanges) {
        await Product.collection.updateOne(
          { _id: prod._id },
          { $set: updates },
        );
      }
    }

    console.log(
      "Resumen de migración:",
      JSON.stringify({ categories: categorySummary, products: productSummary }, null, 2),
    );
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error("Error en migración:", err);
  process.exit(1);
});
