const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function resolveImageUrl(image) {
  if (!image) return "";
  if (/^https?:\/\//i.test(image) || /^data:/i.test(image) || /^blob:/i.test(image)) {
    return image;
  }
  if (image.startsWith("/uploads/")) {
    const apiBase = API.replace(/\/api\/?$/, "");
    return `${apiBase}${image}`;
  }
  return image;
}
