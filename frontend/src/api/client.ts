import axios, { AxiosError } from 'axios';
import { useUiStore } from '@/stores/ui';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (!config.headers?.['X-Silent-Loading']) {
      useUiStore().startLoading();
    }
    return config;
  },
  (error) => {
    useUiStore().stopLoading();
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    if (!response.config.headers?.['X-Silent-Loading']) {
      useUiStore().stopLoading();
    }
    return response;
  },
  (error: AxiosError<{ message?: string; system_suspended?: boolean; errors?: Record<string, string[]> }>) => {
    if (!error.config?.headers?.['X-Silent-Loading']) {
      useUiStore().stopLoading();
    }
    if (error.response?.status === 503 && error.response.data?.system_suspended) {
      if (window.location.pathname !== '/sistema-suspendido' && window.location.pathname !== '/login') {
        window.location.href = '/sistema-suspendido';
      }
    }
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/forgot-password', '/reset-password', '/two-factor-challenge', '/sistema-suspendido', '/'].includes(currentPath)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extractValidationErrors(error: unknown): Record<string, string[]> {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { errors?: Record<string, string[]>; message?: string } | undefined;
    if (data?.errors) {
      return data.errors;
    }
    if (data?.message) {
      return { general: [data.message] };
    }
  }
  return { general: ['Ocurrió un error inesperado.'] };
}
