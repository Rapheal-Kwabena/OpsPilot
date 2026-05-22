import axios from 'axios';
import type { AuthResponse, SignupPendingResponse, Workflow, WorkflowDetail, User } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor: attach Bearer token ────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor: auto-logout on 401 ───────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────
export const authService = {
  /** Sign up — may return a SignupPendingResponse if email confirmation is needed */
  signup: async (email: string, password: string): Promise<AuthResponse | SignupPendingResponse> => {
    const { data } = await api.post('/api/auth/signup', { email, password });
    return data;
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post('/api/auth/login', { email, password });
    return data;
  },

  /** Send a password-reset email */
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post('/api/auth/forgot-password', { email });
    return data;
  },

  /** Exchange recovery tokens (from email link) for a new password */
  resetPassword: async (
    access_token: string,
    refresh_token: string,
    new_password: string
  ): Promise<{ message: string }> => {
    const { data } = await api.put('/api/auth/reset-password', {
      access_token,
      refresh_token,
      new_password,
    });
    return data;
  },

  verifyOtp: async (
    email: string,
    token: string,
    type: 'signup' | 'recovery'
  ): Promise<AuthResponse> => {
    const { data } = await api.post('/api/auth/verify-otp', { email, token, type });
    return data;
  },

  resetPasswordOtp: async (
    email: string,
    token: string,
    new_password: string
  ): Promise<{ message: string }> => {
    const { data } = await api.post('/api/auth/reset-password-otp', { email, token, new_password });
    return data;
  },

  verify: async (token: string): Promise<{ valid: boolean; user_id: string }> => {
    const { data } = await api.post('/api/auth/verify', { token });
    return data;
  },

  me: async (): Promise<User> => {
    const { data } = await api.get('/api/auth/me');
    return data;
  },

  changePassword: async (newPassword: string): Promise<{ message: string }> => {
    const { data } = await api.put('/api/auth/change-password', { new_password: newPassword });
    return data;
  },
};

// ─── Workflows ───────────────────────────────────────────────
export const workflowService = {
  uploadFile: async (file: File): Promise<Workflow> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post('/api/workflows/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  uploadText: async (textContent: string): Promise<Workflow> => {
    const formData = new FormData();
    formData.append('text_content', textContent);
    const { data } = await api.post('/api/workflows/upload', formData);
    return data;
  },

  getWorkflows: async (): Promise<Workflow[]> => {
    const { data } = await api.get('/api/workflows/');
    return data;
  },

  getWorkflow: async (workflowId: string): Promise<WorkflowDetail> => {
    const { data } = await api.get(`/api/workflows/${workflowId}`);
    return data;
  },

  deleteWorkflow: async (workflowId: string): Promise<void> => {
    await api.delete(`/api/workflows/${workflowId}`);
  },

  getStats: async (): Promise<{ total: number; completed: number; processing: number; failed: number }> => {
    const { data } = await api.get('/api/workflows/stats');
    return data;
  },

  clearAllWorkflows: async (): Promise<void> => {
    await api.delete('/api/workflows/');
  },
};

export default api;
