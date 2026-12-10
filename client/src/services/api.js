import axios from 'axios';

export const nodeApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

nodeApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('fleetora_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

nodeApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('fleetora_token');
      localStorage.removeItem('fleetora_user');
      window.dispatchEvent(new Event('fleetora:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const aiApi = axios.create({
  baseURL: import.meta.env.VITE_AI_URL || 'http://localhost:8000'
});

export const mlApi = aiApi;

