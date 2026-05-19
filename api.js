// utils/api.js
import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const API = {
  // Drones
  drones: () => api.get('/drones').then(r => r.data),
  drone: (id) => api.get(`/drones/${id}`).then(r => r.data),
  takeoff: (id) => api.post(`/drones/${id}/takeoff`).then(r => r.data),
  goto: (id, lat, lon) => api.post(`/drones/${id}/goto`, { lat, lon }).then(r => r.data),
  deliver: (id) => api.post(`/drones/${id}/deliver`).then(r => r.data),
  returnHome: (id) => api.post(`/drones/${id}/return`).then(r => r.data),
  emergency: (id) => api.post(`/drones/${id}/emergency`).then(r => r.data),
  missionPlan: (id, lat, lon) => api.post(`/drones/${id}/plan`, { lat, lon }).then(r => r.data),

  // Missions
  missions: (params = {}) => api.get('/missions', { params }).then(r => r.data),

  // Analytics
  analytics: () => api.get('/analytics').then(r => r.data),
  mlAnalysis: () => api.get('/analytics/ml').then(r => r.data),
  anomalies: () => api.get('/analytics/anomalies').then(r => r.data),
  predictBattery: (distance) => api.post('/analytics/predict-battery', { distance }).then(r => r.data),
  dronePerformance: () => api.get('/analytics/drone-performance').then(r => r.data),

  // AI / RAG
  aiQuery: (query) => api.post('/ai/query', { query }).then(r => r.data),
  aiInsights: () => api.get('/ai/insights').then(r => r.data),

  // Weather
  weather: () => api.get('/weather').then(r => r.data),

  // Health
  health: () => api.get('/health').then(r => r.data),
};

export default api;