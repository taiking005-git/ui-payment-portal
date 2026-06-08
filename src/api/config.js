export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || "").trim(),
};

export const buildApiUrl = (path) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_CONFIG.baseUrl}${normalizedPath}`;
};
