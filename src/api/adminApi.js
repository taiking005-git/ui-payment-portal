import { buildApiUrl } from "./config";
import {
  apiRequest,
  getAuthToken,
  setAuthToken,
  unwrapApiData,
} from "./httpClient";

function unwrapCollection(payload) {
  const data = unwrapApiData(payload);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function getCurrentAdminApi() {
  const response = await apiRequest("/auth/admin/me");
  return response.ok ? unwrapApiData(response.data)?.admin : null;
}

export async function logoutAdminApi() {
  await apiRequest("/auth/admin/logout", { method: "POST" });
  setAuthToken(null);
}

export async function changeAdminPasswordApi(currentPassword, password) {
  const response = await apiRequest("/admin/password", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      current_password: currentPassword,
      password,
      password_confirmation: password,
    }),
  });
  return response.ok;
}

export async function listProductsApi() {
  const response = await apiRequest("/admin/products");
  return response.ok ? unwrapCollection(response.data) : [];
}

export async function createProductApi(product) {
  const response = await apiRequest("/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: product.name,
      price: Number(product.price),
      category: product.category,
      product_type: product.productType || "custom",
      description: product.description,
      available: product.available ?? true,
    }),
  });
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function updateProductApi(productId, data) {
  const response = await apiRequest(`/admin/products/${productId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function setProductAvailabilityApi(productId, available) {
  const response = await apiRequest(
    `/admin/products/${productId}/availability`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available }),
    },
  );
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function deleteProductApi(productId) {
  const response = await apiRequest(`/admin/products/${productId}`, {
    method: "DELETE",
  });
  return response.ok;
}

export async function listPickupPointsApi() {
  const response = await apiRequest("/admin/pickup-points");
  return response.ok ? unwrapCollection(response.data) : [];
}

export async function createPickupPointApi(name) {
  const response = await apiRequest("/admin/pickup-points", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, active: true }),
  });
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function deletePickupPointApi(id) {
  const response = await apiRequest(`/admin/pickup-points/${id}`, {
    method: "DELETE",
  });
  return response.ok;
}

export async function listTransactionsApi(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const response = await apiRequest(`/admin/transactions${qs ? `?${qs}` : ""}`);
  return response.ok ? unwrapCollection(response.data) : [];
}

export async function confirmPickupApi(transactionId) {
  const response = await apiRequest(
    `/admin/transactions/${transactionId}/confirm-pickup`,
    { method: "POST" },
  );
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function approveDocumentApi(documentId) {
  const response = await apiRequest(`/admin/documents/${documentId}/approve`, {
    method: "POST",
  });
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function listAdminsApi() {
  const response = await apiRequest("/admin/admins");
  return response.ok ? unwrapCollection(response.data) : [];
}

export async function createAdminApi(admin) {
  const response = await apiRequest("/admin/admins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(admin),
  });
  return response.ok ? unwrapApiData(response.data) : null;
}

export async function deleteAdminApi(adminId) {
  const response = await apiRequest(`/admin/admins/${adminId}`, {
    method: "DELETE",
  });
  return response.ok;
}

export async function downloadSalesReportApi(category) {
  const qs = new URLSearchParams({ format: "csv" });
  if (category && category !== "all") {
    if (["student", "staff"].includes(category)) qs.set("category", category);
    if (["lanyard", "card"].includes(category))
      qs.set("productType", category === "card" ? "id_card" : category);
  }
  const response = await apiRequest(`/admin/reports/sales?${qs.toString()}`);
  return response;
}

export async function downloadVerificationSample() {
  try {
    const token = getAuthToken();
    const response = await fetch(buildApiUrl("/verification/template"), {
      headers: {
        Accept:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv, */*",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      return false;
    }

    const blob = await response.blob();
    if (!blob.size) {
      return false;
    }

    const disposition = response.headers.get("content-disposition") || "";
    const filenameMatch = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
    const filename = filenameMatch
      ? decodeURIComponent(filenameMatch[1])
      : "verification_template.xlsx";
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    return true;
  } catch {
    return false;
  }
}

export async function getVerificationStatsApi() {
  const response = await apiRequest("/admin/verification-stats");
  return response.ok
    ? unwrapApiData(response.data)
    : { studentCount: 0, staffCount: 0 };
}
