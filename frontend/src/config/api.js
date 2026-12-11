
// API configuration for different environments.
// In production the FastAPI backend serves this app from the same origin, so
// requests use relative /api paths. For local development, `npm start` proxies
// /api to http://localhost:8000 (see "proxy" in package.json). Set
// REACT_APP_API_URL (e.g. in an untracked frontend/.env.local) to override.
const API_BASE_URL = (process.env.REACT_APP_API_URL || '').replace(/\/+$/, '');

export const API_ENDPOINTS = {
  contact: `${API_BASE_URL}/api/contact`,
  chat: `${API_BASE_URL}/api/chat`,
  chatSuggestions: `${API_BASE_URL}/api/chat/suggestions`,
  chatHealth: `${API_BASE_URL}/api/chat/health`,
  contactHealth: `${API_BASE_URL}/api/contact/health`
};

export default API_BASE_URL;