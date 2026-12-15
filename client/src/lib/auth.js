// localStorage keeps data in the browser even after the page is reloaded or closed.
// All token reads/writes go through these helpers so the key name lives in one place.
const TOKEN_KEY = 'hms_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
