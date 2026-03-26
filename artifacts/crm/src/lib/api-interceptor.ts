import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Set the API server base URL: all /api/* calls go through the same base path prefix
// The Vite dev server proxies /BASE/api/* → the api-server
// In production the reverse proxy handles it
setBaseUrl(BASE);

// Provide JWT token from localStorage to all API client requests
setAuthTokenGetter(() => localStorage.getItem("crm_token"));

// Listen for unauthorized events fired by the API client
// (handled in use-auth.tsx via the auth-unauthorized event)
export {};
