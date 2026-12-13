import axios from 'axios';

export const TOKEN_KEY = 'hemomatch_token';

// One axios instance for the whole app. In dev, '/api' is proxied to the Express server.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Attach the login token (if any) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any axios error into a message we can show the user.
export function getErrorMessage(err) {
  return err.response?.data?.message || 'Could not reach the server. Please try again.';
}

// Turns the server's validation errors into { fieldName: message } for showing under inputs.
// Nested fields like "location.lat" are reported under "location".
export function getFieldErrors(err) {
  const fieldErrors = {};
  (err.response?.data?.errors || []).forEach(({ field, message }) => {
    const key = field.split('.')[0];
    if (!fieldErrors[key]) fieldErrors[key] = message;
  });
  return fieldErrors;
}

export default api;
