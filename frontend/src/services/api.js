import axios from 'axios';

const API_BASE    = '/api';
const STATIC_BASE = '';  // Vite proxies /static → http://127.0.0.1:8000/static
const TOKEN_KEY   = 'wg_token';

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Accept': 'application/json' },
});

// Attach JWT token on every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('wg_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Redirect to login on 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('wg_token');
      localStorage.removeItem('wg_username');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Attach JWT token to every request if present
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If 401, clear token so AuthContext forces re-login
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      // Only clear if it's not the auth endpoints themselves
      const url = err?.config?.url || '';
      if (!url.includes('/auth/')) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem('wg_user');
      }
    }
    return Promise.reject(err);
  },
);

/**
 * Resolves a static image path returned by the backend.
 */
export function resolveImageUrl(path) {
  if (!path) return 'https://placehold.co/80x80/161616/22c55e?text=N/A';
  if (path.startsWith('http')) return path;
  return `${STATIC_BASE}${path}`;
}

export const api = {
  // ── Health & System ──────────────────────────────────────
  getHealth: async () => {
    const res = await apiClient.get('/health');
    return res.data;
  },

  getModelInfo: async () => {
    const res = await apiClient.get('/model/info');
    return res.data;
  },

  reloadModel: async () => {
    const res = await apiClient.post('/model/reload');
    return res.data;
  },

  // ── Auth ─────────────────────────────────────────────────
  login: async (username, password) => {
    const res = await apiClient.post('/auth/login', { username, password });
    return res.data;
  },

  verifyOtp: async (username, otp) => {
    const res = await apiClient.post('/auth/verify-otp', { username, otp });
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  changePassword: async (oldPassword, newPassword) => {
    const res = await apiClient.post('/auth/change-password', { 
      old_password: oldPassword, 
      new_password: newPassword 
    });
    return res.data;
  },

  // ── User Profile & Settings ──────────────────────────────
  getUserSettings: async () => {
    const res = await apiClient.get('/user/settings');
    return res.data;
  },

  updateProfile: async (profileData) => {
    const res = await apiClient.put('/user/profile', profileData);
    return res.data;
  },

  updateSMSSettings: async (smsSettings) => {
    const res = await apiClient.put('/user/settings/sms', smsSettings);
    return res.data;
  },

  updateEmailSettings: async (emailSettings) => {
    const res = await apiClient.put('/user/settings/email', emailSettings);
    return res.data;
  },

  updateSecondaryContact: async (contactData) => {
    const res = await apiClient.put('/user/settings/secondary-contact', contactData);
    return res.data;
  },

  testSMS: async () => {
    const res = await apiClient.post('/user/test-sms');
    return res.data;
  },

  testEmail: async () => {
    const res = await apiClient.post('/user/test-email');
    return res.data;
  },

  // ── Detection Inference ──────────────────────────────────
  detectWildlife: async (formData) => {
    const res = await apiClient.post('/detect', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  captureStreamFrame: async (formData) => {
    try {
      const res = await apiClient.post('/detect/stream/frame', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        responseType: 'blob',
      });
      return res.data;
    } catch (error) {
      if (typeof Blob !== 'undefined' && error.response?.data instanceof Blob) {
        const errorText = await error.response.data.text();
        if (errorText) error.response.data = JSON.parse(errorText);
      }
      throw error;
    }
  },

  // ── Events (History) ─────────────────────────────────────
  getEvents: async (params = {}) => {
    const merged = { limit: 100, ...params };
    const res = await apiClient.get('/events', { params: merged });
    return res.data;
  },

  getEventById: async (id) => {
    const res = await apiClient.get(`/events/${id}`);
    return res.data;
  },

  deleteEvent: async (id) => {
    const res = await apiClient.delete(`/events/${id}`);
    return res.data;
  },

  // ── Analytics ────────────────────────────────────────────
  getAnalyticsSummary: async () => {
    const res = await apiClient.get('/analytics/summary');
    return res.data;
  },

  getSpeciesAnalytics: async () => {
    const res = await apiClient.get('/analytics/species');
    return res.data;
  },

  getTimelineAnalytics: async (days = 7) => {
    const res = await apiClient.get('/analytics/timeline', { params: { days } });
    return res.data;
  },

  // ── Alerts ───────────────────────────────────────────────
  getAlerts: async (params = {}) => {
    const merged = { limit: 100, ...params };
    const res = await apiClient.get('/alerts', { params: merged });
    return res.data;
  },

  acknowledgeAlert: async (alertId, acknowledgedBy = 'Control Room Operator') => {
    const res = await apiClient.post(`/alerts/${alertId}/ack`, {
      acknowledged_by: acknowledgedBy,
    });
    return res.data;
  },

  getAlertConfigs: async () => {
    const res = await apiClient.get('/alerts/configs');
    return res.data;
  },

  updateAlertConfig: async (configData) => {
    const res = await apiClient.post('/alerts/configure', configData);
    return res.data;
  },

  getEscalations: async () => {
    const res = await apiClient.get('/escalations');
    return res.data;
  },

  // ── Notifications ────────────────────────────────────────
  testNotification: async () => {
    const res = await apiClient.post('/notifications/test');
    return res.data;
  },

  // ── Auto-Scan ────────────────────────────────────────────
  startScanner: async (folderPath) => {
    const res = await apiClient.post('/scanner/start', { folder_path: folderPath });
    return res.data;
  },

  stopScanner: async () => {
    const res = await apiClient.post('/scanner/stop');
    return res.data;
  },

  getScannerStatus: async () => {
    const res = await apiClient.get('/scanner/status');
    return res.data;
  },

  // ── Settings ─────────────────────────────────────────────
  getAllSettings: async () => {
    const res = await apiClient.get('/settings/all');
    return res.data;
  },

  saveSmsSettings: async (data) => {
    const res = await apiClient.post('/settings/sms', data);
    return res.data;
  },

  saveEmailSettings: async (data) => {
    const res = await apiClient.post('/settings/email', data);
    return res.data;
  },

  saveEscalationSettings: async (data) => {
    const res = await apiClient.post('/settings/escalation', data);
    return res.data;
  },

  testSms: async () => {
    const res = await apiClient.post('/settings/sms/test');
    return res.data;
  },

  testEmail: async () => {
    const res = await apiClient.post('/settings/email/test');
    return res.data;
  },
};

export default api;
