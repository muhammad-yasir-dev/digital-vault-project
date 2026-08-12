import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vault_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403) {
      localStorage.removeItem('vault_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ══════════════════════════════════════
// AUTH
// ══════════════════════════════════════
export const authAPI = {
  signup: (data: { email: string; password: string; full_name: string }) =>
    api.post('/auth/signup', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  me: () => api.get('/auth/me'),

  changePassword: (data: { current_password: string; new_password: string }) =>
    api.put('/auth/change-password', data),
};

// ══════════════════════════════════════
// VAULT
// ══════════════════════════════════════
export const vaultAPI = {
  getItems: () => api.get('/vault/items'),

  getItem: (id: string) => api.get(`/vault/items/${id}`),

  addItem: (data: {
    item_type: string;
    item_name: string;
    encrypted_blob: string;
    metadata?: object;
  }) => api.post('/vault/items', data),

  updateItem: (id: string, data: object) => api.put(`/vault/items/${id}`, data),

  deleteItem: (id: string) => api.delete(`/vault/items/${id}`),

  getStats: () => api.get('/vault/stats'),

  finalize: (data: { master_secret: number[] }) => api.post('/vault/finalize', data),
};

// ══════════════════════════════════════
// NOMINEES
// ══════════════════════════════════════
export const nomineeAPI = {
  getNominees: () => api.get('/nominees'), // RESTORED — yeh missing tha

  addNominee: (data: {
    full_name: string;
    email: string;
    relationship?: string;
  }) => api.post('/nominees', data),

  deleteNominee: (id: string) => api.delete(`/nominees/${id}`),

  getUnlockInfo: (token: string) => api.get(`/nominees/unlock-info/${token}`),

  submitShare: (data: { token: string; share_base64: string }) =>
    api.post('/nominees/submit-share', data),
};

// ══════════════════════════════════════
// ACTIVITY
// ══════════════════════════════════════
export const activityAPI = {
  getStatus: () => api.get('/activity/status'),

  checkIn: () => api.post('/activity/checkin'),

  cancelUnlock: () => api.post('/activity/cancel-unlock'),

  getUnlockStatus: () => api.get('/activity/unlock-status'),
};

export default api;