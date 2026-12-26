
import api from "./api";

const TOKEN_KEY = "access_token";

// Save token for the current browser session
export function setAuthToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);

  api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
}

// Restore token when the application loads
export function restoreAuthToken() {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  }

  return token;
}

// Login user
export async function loginUser(email, password) {
  const response = await api.post("/api/auth/login", {
    email,
    password,
  });

  const token = response.data.access_token;

  setAuthToken(token);

  return token;
}

// Get logged-in user's profile
export async function getCurrentUser() {
  const response = await api.get("/api/auth/me");

  return response.data;
}

// Logout user
export function logoutUser() {
  sessionStorage.removeItem(TOKEN_KEY);

  delete api.defaults.headers.common["Authorization"];
}
