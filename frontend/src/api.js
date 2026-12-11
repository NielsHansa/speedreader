// API-Client
const TOKEN_KEY = 'sr_token';

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
export function clearToken() { localStorage.removeItem(TOKEN_KEY); }

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(path, { ...options, headers });
  if (res.status === 401) {
    clearToken();
    // Sanfter Redirect statt hartem location-Wechsel (killt sonst PWA-Ansicht in Safari weiß)
    if (!window.location.pathname.startsWith('/login')) {
      window.location.assign('/login');
    }
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err.error || `HTTP ${res.status}`);
    e.code = err.error;
    throw e;
  }
  return res.json();
}

export const api = {
  register: (token, password) =>
    request('/api/auth/register', { method: 'POST', body: { token, password } }),
  login: (username, password) =>
    request('/api/auth/login', { method: 'POST', body: { username, password } }),
  me: () => request('/api/auth/me'),
  updateSettings: (patch) =>
    request('/api/settings', { method: 'PATCH', body: patch }),
  listItems: (params = '') => request(`/api/items${params}`),
  getItem: (id) => request(`/api/items/${id}`),
  addUrl: (url, title, tags) =>
    request('/api/items/url', { method: 'POST', body: { url, title, tags } }),
  uploadFile: (file, title, tags) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('title', title);
    if (tags) fd.append('tags', tags);
    return request('/api/items/upload', { method: 'POST', body: fd });
  },
  updateItem: (id, patch) =>
    request(`/api/items/${id}`, { method: 'PATCH', body: patch }),
  saveProgress: (id, last_word_index, percent) =>
    request(`/api/items/${id}/progress`, { method: 'POST', body: { last_word_index, percent } }),
  deleteItem: (id) => request(`/api/items/${id}`, { method: 'DELETE' }),
};
