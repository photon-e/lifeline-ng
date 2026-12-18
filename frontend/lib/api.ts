import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const api = axios.create({ baseURL: API_BASE });
export const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws/incidents/';

const ACCESS_KEY = 'lifeline_access';
const REFRESH_KEY = 'lifeline_refresh';

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: string;
  phone_number: string;
  is_verified_responder: boolean;
};

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function clearAuth() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function login(username: string, password: string) {
  const { data } = await axios.post(`${API_BASE}/auth/login/`, { username, password });
  localStorage.setItem(ACCESS_KEY, data.access);
  localStorage.setItem(REFRESH_KEY, data.refresh);
  const profile = await fetchProfile();
  return profile;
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
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) {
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