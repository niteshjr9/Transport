import { auth } from "./firebase.js";

// PHP backend lives under ../api (sibling of /public in XAMPP)
// So if you open http://localhost/FleetRTD/public/,
// requests go to http://localhost/FleetRTD/api/...
const API_BASE = "../api";

async function getIdToken() {
  const user = auth.currentUser;
  if (!user) return null;
  return await user.getIdToken();
}

export async function apiRequest(path, options = {}) {
  const token = await getIdToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  if (token) headers["Authorization"] = "Bearer " + token;

  const res = await fetch(API_BASE + path, {
    ...options,
    headers
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || "API error");
  }
  if (res.status === 204) return null;
  return res.json();
}

