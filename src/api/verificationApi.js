import { apiRequest, setAuthToken, unwrapApiData } from "./httpClient";

export async function uploadVerificationFilesApi(files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("files[]", file));

  const result = await apiRequest("/verification/upload", {
    method: "POST",
    body: formData,
    headers: {},
  });

  if (!result.ok || !result.data) {
    return null;
  }

  return unwrapApiData(result.data);
}

export async function verifyIdentityApi(role, idValue) {
  const result = await apiRequest("/verification/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, id: idValue }),
  });

  if (!result.ok || !result.data) {
    return null;
  }

  return unwrapApiData(result.data);
}

export async function adminLoginApi(username, password) {
  const result = await apiRequest("/auth/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!result.ok || !result.data) {
    return null;
  }

  const data = unwrapApiData(result.data);
  if (data?.token) {
    setAuthToken(data.token);
  }

  return data;
}
