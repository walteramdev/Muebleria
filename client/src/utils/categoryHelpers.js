const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const normalizeCategorySubcategories = (subcategories) => {
  if (!Array.isArray(subcategories)) return [];
  return subcategories
    .map((item) => {
      if (typeof item === "string") {
        const trimmed = item.trim();
        return trimmed ? { _id: "", name: trimmed } : null;
      }
      if (item && typeof item === "object" && typeof item.name === "string") {
        const trimmed = item.name.trim();
        return trimmed
          ? { _id: item._id ? String(item._id) : "", name: trimmed }
          : null;
      }
      return null;
    })
    .filter(Boolean);
};

export const getProductCategoryId = (product) => {
  const cat = product?.category;
  if (!cat) return "";
  if (typeof cat === "object") {
    return String(cat._id || "");
  }
  return "";
};

export const getProductCategoryName = (product) => {
  const cat = product?.category;
  if (!cat) return "";
  if (typeof cat === "object") {
    return cat.name || "";
  }
  return typeof cat === "string" ? cat : "";
};

export const getProductSubcategoryId = (product) => {
  const sub = product?.subcategory;
  if (!sub) return "";
  if (typeof sub === "object") {
    return String(sub._id || "");
  }
  if (typeof sub === "string" && OBJECT_ID_REGEX.test(sub.trim())) {
    return sub.trim();
  }
  return "";
};

export const getProductSubcategoryName = (product, categoryDefinitions = []) => {
  const sub = product?.subcategory;
  if (!sub) return "";

  if (typeof sub === "object" && typeof sub.name === "string") {
    return sub.name;
  }

  const subId = getProductSubcategoryId(product);
  const embeddedSubs = normalizeCategorySubcategories(
    product?.category?.subcategories,
  );

  if (subId) {
    const embeddedMatch = embeddedSubs.find((s) => s._id === subId);
    if (embeddedMatch) return embeddedMatch.name;

    const catId = getProductCategoryId(product);
    const catDef = categoryDefinitions.find(
      (c) => catId && String(c._id) === String(catId),
    );
    const defSubs = normalizeCategorySubcategories(catDef?.subcategories);
    const defMatch = defSubs.find((s) => s._id === subId);
    if (defMatch) return defMatch.name;

    return "";
  }

  return typeof sub === "string" ? sub : "";
};

export const matchesCategory = (product, categoryDef, selectedCategoryName) => {
  if (!selectedCategoryName || selectedCategoryName === "Todos") {
    return true;
  }

  const productCatId = getProductCategoryId(product);
  if (categoryDef?._id && productCatId) {
    return String(productCatId) === String(categoryDef._id);
  }

  const productCatName = getProductCategoryName(product);
  return (
    productCatName.toLowerCase() === String(selectedCategoryName).toLowerCase()
  );
};

export const matchesSubcategory = (
  product,
  selectedSubcategoryObj,
  selectedSubcategoryName,
) => {
  if (!selectedSubcategoryName) return true;

  const productSubId = getProductSubcategoryId(product);
  if (selectedSubcategoryObj?._id && productSubId) {
    return String(productSubId) === String(selectedSubcategoryObj._id);
  }

  const productSubName = getProductSubcategoryName(product);
  return (
    productSubName.toLowerCase() ===
    String(selectedSubcategoryName).toLowerCase()
  );
};
