import { getToken } from './auth.js';

const API_URL = import.meta.env.VITE_API_URL;

// An Error that also remembers the HTTP status and any field errors from the API
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// One place for every API call:
// - adds the base URL and the login token
// - sends and reads JSON
// - throws ApiError for any non-2xx response, so callers can use try/catch
//
// Usage: const data = await apiRequest('/users');
//        const data = await apiRequest('/users', { method: 'POST', body: { name: 'Asha' } });
export async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch itself only fails when the server can't be reached
    throw new ApiError('Cannot reach the server. Please try again later.', 0);
  }

  // Some responses might have no JSON body; treat that as an empty object
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.error || 'Something went wrong', response.status, data.details);
  }
  return data;
}
