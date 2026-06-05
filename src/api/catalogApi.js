import { apiRequest, unwrapApiData } from "./httpClient";

export async function getCatalogApi() {
  const response = await apiRequest("/catalog");
  if (!response.ok || !response.data) {
    return null;
  }

  return unwrapApiData(response.data);
}
