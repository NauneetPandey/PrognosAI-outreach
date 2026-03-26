import { setBaseUrl } from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Set the API server base URL: all /api/* calls go through the same base path prefix.
// The Vite dev server proxies /BASE/api/* → the api-server.
// In production the reverse proxy handles it.
setBaseUrl(BASE);

// Auth is handled via httpOnly cookies set by the server on login.
// The browser sends the cookie automatically on each request.
// No token getter or localStorage needed.
export {};
