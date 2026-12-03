import axios from 'axios';

// The centralized API client for the frontend.
// Automatically points to the Core Backend Monolith.
// Uses relative '/api/v1' which Vite proxies to http://localhost:8081 locally,
// and works seamlessly through any public tunnel (Cloudflare, ngrok) or production domain.
const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return '/api/v1';
};

export const API_BASE_URL = getApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// A helper to inject the token into requests (called from React context/hooks)
export const setAuthToken = (token: string | null) => {
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};
