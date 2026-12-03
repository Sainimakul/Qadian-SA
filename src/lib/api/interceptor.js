import { BASE_URL, REQUEST_TIMEOUT, UPLOAD_TIMEOUT } from "./config";
import { tokenStorage } from "@/storage/tokenStorage";

let onUnauthorized = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(method, path, body, options = {}) {
  const token = tokenStorage.getToken();

  const headers = {};
  const isFormData = body instanceof FormData;
  if (!isFormData) headers["Content-Type"] = "application/json";
  if (token)        headers["Authorization"] = `Bearer ${token}`;

  // File uploads need a much longer timeout than normal JSON requests.
  const timeout = options.timeout ?? (isFormData ? UPLOAD_TIMEOUT : REQUEST_TIMEOUT);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body
        ? isFormData ? body : JSON.stringify(body)
        : undefined,
      signal: controller.signal,
    });

    if (res.status === 401) {
      const text  = await res.text();
      const msg   = text ? (JSON.parse(text)?.message ?? "Session expired.") : "Session expired.";
      tokenStorage.clearTokens();
      if (!path.includes("/auth/")) onUnauthorized?.();
      return { success: false, message: msg };
    }

    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, message: `Server error (${res.status}).` };
    }
  } catch (err) {
    if (err.name === "AbortError")
      return { success: false, message: "Request timed out. Please try again." };
    return { success: false, message: "Network error. Check your connection." };
  } finally {
    clearTimeout(timer);
  }
}

export default request;
