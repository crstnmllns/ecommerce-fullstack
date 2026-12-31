import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url ?? '';
    const isCredentialRequest = url.includes('/auth/login') || url.includes('/auth/signup');
    if (
      error?.response?.status === 401 &&
      !isCredentialRequest &&
      typeof window !== 'undefined' &&
      localStorage.getItem('token')
    ) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
