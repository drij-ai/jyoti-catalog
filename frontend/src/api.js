const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
export const getToken = () => localStorage.getItem("owner_token");

async function req(path, { method = "GET", body, form, auth } = {}) {
  const headers = {};
  if (auth) headers.Authorization = "Token " + getToken();
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(path.startsWith("http") ? path : BASE + path, {
    method, headers, body: form || (body ? JSON.stringify(body) : undefined),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error("API error"), { status: res.status, data });
  return data;
}

export const api = {
  get: (p, auth) => req(p, { auth }),
  post: (p, body, auth) => req(p, { method: "POST", body, auth }),
  patch: (p, body, auth) => req(p, { method: "PATCH", body, auth }),
  del: (p) => req(p, { method: "DELETE", auth: true }),
  upload: (p, form) => req(p, { method: "POST", form, auth: true }),
};
