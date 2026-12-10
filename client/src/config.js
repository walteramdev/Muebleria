export const API_BASE_URL =
  import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`;

export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dueakzjkm";

export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "muebleria_unsigned";

export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

export const getCloudinaryImageUrl = (
  imageData,
  size = 800,
  transform = "c_fill,g_auto,f_auto,q_auto,b_white",
) => {
  if (!imageData) return "";

  const publicId =
    typeof imageData === "object" ? imageData.public_id : imageData;
  const fallbackUrl = typeof imageData === "object" ? imageData.url || "" : "";

  if (!publicId) {
    return fallbackUrl;
  }

  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/w_${size},h_${size},${transform}/${publicId}`;
};
