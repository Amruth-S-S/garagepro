export const token = {
  get: () => sessionStorage.getItem('gp_token'),
  set: (t) => (t ? sessionStorage.setItem('gp_token', t) : sessionStorage.removeItem('gp_token')),
};

// Empty in development: Vite proxies /api to localhost:4000 (vite.config.js).
// In a production build it comes from .env.production (the live backend).
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token.get() && { Authorization: `Bearer ${token.get()}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') {
    token.set(null);
    window.location.assign('/');
  }
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server. Check that the backend is running.');
  return data;
}
