import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any failure into a readable message (including per-field validation errors).
export const errorMessage = (err) => {
  const data = err.response?.data;
  if (data?.details?.length && data.details[0].message) return data.details.map((d) => d.message).join('. ');
  return data?.error || 'Network error. Is the server running?';
};

export default api;
