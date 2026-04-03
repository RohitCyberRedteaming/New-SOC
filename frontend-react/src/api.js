import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (username, password) => api.post('/api/auth/login', { username, password }),
  me: () => api.get('/api/auth/me'),
};

export const dashboardAPI = {
  summary: () => api.get('/api/dashboard/summary'),
  metrics: () => api.get('/api/dashboard/metrics'),
};

export const alertsAPI = {
  list: (params) => api.get('/api/alerts', { params }),
  get: (id) => api.get(`/api/alerts/${id}`),
  create: (data) => api.post('/api/alerts', data),
  updateStatus: (id, status) => api.patch(`/api/alerts/${id}/status`, { status }),
  investigate: (id) => api.post(`/api/alerts/${id}/investigate`),
  triage: (id) => api.post(`/api/alerts/${id}/triage`),
};

export const incidentsAPI = {
  list: (params) => api.get('/api/incidents', { params }),
  get: (id) => api.get(`/api/incidents/${id}`),
  create: (data) => api.post('/api/incidents', data),
  update: (id, data) => api.patch(`/api/incidents/${id}`, data),
  analyze: (id) => api.post(`/api/incidents/${id}/analyze`),
  createTicket: (id, system) => api.post(`/api/incidents/${id}/ticket`, { system }),
};

export const chatAPI = {
  send: (message, session_id, context) => api.post('/api/chat', { message, session_id, context }),
  clear: (session_id) => api.delete(`/api/chat/${session_id}`),
};

export const threatIntelAPI = {
  feeds: () => api.get('/api/threat-intel/feeds'),
  enrich: (ioc, type) => api.post('/api/threat-intel/enrich', { ioc, type }),
  bulkEnrich: (iocs) => api.post('/api/threat-intel/bulk-enrich', { iocs }),
};

export const mitreAPI = {
  tactics: () => api.get('/api/mitre/tactics'),
  techniques: () => api.get('/api/mitre/techniques'),
  map: (data) => api.post('/api/mitre/map', data),
};

export const uebaAPI = {
  profiles: (limit) => api.get('/api/ueba/profiles', { params: { limit } }),
  anomalies: (limit) => api.get('/api/ueba/anomalies', { params: { limit } }),
};

export const darkwebAPI = {
  findings: () => api.get('/api/darkweb/findings'),
  scan: (keywords) => api.post('/api/darkweb/scan', { keywords }),
  checkEmail: (email) => api.post('/api/darkweb/check-email', { email }),
  checkDomain: (domain) => api.post('/api/darkweb/check-domain', { domain }),
};

export const complianceAPI = {
  frameworks: () => api.get('/api/compliance/frameworks'),
  assess: (fw) => api.get(`/api/compliance/${fw}`),
  gapReport: (fw) => api.get(`/api/compliance/${fw}/gap-report`),
};

export const soarAPI = {
  playbooks: () => api.get('/api/soar/playbooks'),
  execute: (playbook_id, trigger_data, dry_run) =>
    api.post('/api/soar/execute', { playbook_id, trigger_data, dry_run }),
};

export const huntAPI = {
  hypotheses: () => api.get('/api/threat-hunt/hypotheses'),
  execute: (hypothesis_id, context) => api.post('/api/threat-hunt/execute', { hypothesis_id, context }),
  custom: (hypothesis, data_sources) => api.post('/api/threat-hunt/custom', { hypothesis, data_sources }),
};

export const voiceAPI = {
  command: (transcript) => api.post('/api/voice/command', { transcript }),
};

export default api;
