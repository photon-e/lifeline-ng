import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const api = axios.create({ baseURL: API_BASE });
export const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws/incidents/';
export const showDemoLogins = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== '0';

const ACCESS_KEY = 'lifeline_access';
const REFRESH_KEY = 'lifeline_refresh';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: string;
  phone_number: string;
  is_verified_responder: boolean;
};

export type Incident = {
  id: number;
  reporter: number;
  emergency_type: string;
  description: string;
  latitude: number;
  longitude: number;
  status: string;
  created_at: string;
  dispatch_radius_km?: number;
  dispatch_escalation_level?: number;
};

export type EmergencyResponse = {
  id: number;
  incident: number;
  responder: number;
  status: string;
  eta_minutes: number;
  created_at: string;
};

export type Hospital = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  phone: string;
};

export type ResponderProfile = {
  id: number;
  user: number;
  current_latitude: number | null;
  current_longitude: number | null;
  is_online: boolean;
  certification_id: string;
};

export type ResponderAdmin = {
  id: number;
  user: number;
  username: string;
  email: string;
  phone_number: string;
  is_verified_responder: boolean;
  is_online: boolean;
  certification_id: string;
  current_latitude: number | null;
  current_longitude: number | null;
};

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function incidentSocketUrl() {
  const token = getAccessToken();
  if (!token) return wsUrl;
  const join = wsUrl.includes('?') ? '&' : '?';
  return `${wsUrl}${join}token=${encodeURIComponent(token)}`;
}

export function clearAuth() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: string; amount?: string[]; non_field_errors?: string[] } | undefined;
    if (typeof data?.detail === 'string') return data.detail;
    if (data?.amount?.[0]) return data.amount[0];
    if (data?.non_field_errors?.[0]) return data.non_field_errors[0];
  }
  return fallback;
}

export async function login(username: string, password: string) {
  const { data } = await axios.post(`${API_BASE}/auth/login/`, { username, password });
  localStorage.setItem(ACCESS_KEY, data.access);
  localStorage.setItem(REFRESH_KEY, data.refresh);
  return fetchProfile();
}

export async function register(payload: {
  username: string;
  password: string;
  email?: string;
  role?: 'citizen' | 'responder';
  phone_number?: string;
}) {
  await axios.post(`${API_BASE}/auth/register/`, {
    role: 'citizen',
    ...payload,
  });
  return login(payload.username, payload.password);
}

export async function fetchProfile(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>('/auth/profile/');
  return data;
}

export function logout() {
  clearAuth();
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;
    const refresh = typeof window !== 'undefined' ? localStorage.getItem(REFRESH_KEY) : null;
    if (!refresh) {
      clearAuth();
      return Promise.reject(error);
    }
    try {
      const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh });
      localStorage.setItem(ACCESS_KEY, data.access);
      original.headers.Authorization = `Bearer ${data.access}`;
      return api(original);
    } catch {
      clearAuth();
      return Promise.reject(error);
    }
  }
);
