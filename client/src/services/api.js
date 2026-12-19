import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000
});
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('stockpilot.token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export function errorMessage(error) {
  return (
    error.response?.data?.message ||
    (error.code === 'ECONNABORTED'
      ? 'Request timed out. Please try again.'
      : error.message === 'Network Error'
        ? 'Cannot reach the API. Check your connection and server.'
        : 'Something went wrong. Please try again.')
  );
}
export const get = async (path, params) => (await api.get(path, { params })).data.data;
export const post = async (path, body) => (await api.post(path, body)).data.data;
export const put = async (path, body) => (await api.put(path, body)).data.data;
export const remove = async (path) => (await api.delete(path)).data.data;
