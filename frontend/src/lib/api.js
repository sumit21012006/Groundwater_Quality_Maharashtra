const API_BASE =
  import.meta.env.VITE_API_BASE ??
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (err) {
    throw new Error(`Cannot reach backend at ${API_BASE || window.location.origin}`);
  }

  if (!res.ok) {
    throw new Error(`Request failed (${res.status}) — ${path}`);
  }

  try {
    return await res.json();
  } catch (err) {
    throw new Error(`Invalid JSON response — ${path}`);
  }
}

export const API_BASE_URL = API_BASE;

export const getJSON = (path) => request(path);

export const postJSON = (path, body) =>
  request(path, { method: "POST", body: JSON.stringify(body) });

export const figureUrl = (filename) => `${API_BASE}/figures/${filename}`;
