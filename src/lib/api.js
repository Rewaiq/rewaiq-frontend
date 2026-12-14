import axios from 'axios';
import { MAINTENANCE_EVENT, isMaintenanceError } from './maintenance';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('rewaiq_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    if (isMaintenanceError(error)) {
      window.dispatchEvent(new Event(MAINTENANCE_EVENT));
    }
    return Promise.reject(error);
  }
);

export default API;