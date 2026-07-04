// API client for Undating backend

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { User, NearbyUser, Undate, Message, Feedback, VerifyResponse } from './types';

// Change this to your backend URL (ngrok, lan IP, or production)
const API_BASE = 'http://localhost:8000/api';

const TOKEN_KEY = 'undating_session_token';

async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // -- Auth --
  sendCode: (phone: string) =>
    request<{ status: string }>('/phone/send-code', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),

  verifyPhone: async (phone: string, code: string): Promise<VerifyResponse> => {
    const res = await request<VerifyResponse>('/phone/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
    await setToken(res.token);
    return res;
  },

  logout: async (): Promise<void> => {
    await clearToken();
  },

  // -- Profile --
  getProfile: () => request<User>('/profile'),
  updateProfile: (data: { display_name: string; avatar_url?: string; bio?: string; age?: number; gender?: string }) =>
    request<{ status: string }>('/profile', { method: 'POST', body: JSON.stringify(data) }),

  // -- Device (push token) --
  registerDevice: (push_token: string, platform: string) =>
    request<{ status: string }>('/devices/register', {
      method: 'POST',
      body: JSON.stringify({ push_token, platform }),
    }),

  // -- Location --
  updateLocation: (latitude: number, longitude: number) =>
    request<{ status: string }>('/location', {
      method: 'POST',
      body: JSON.stringify({ latitude, longitude }),
    }),

  // -- Availability --
  setAvailability: (available: boolean) =>
    request<{ status: string }>('/availability', {
      method: 'POST',
      body: JSON.stringify({ available }),
    }),

  // -- Nearby --
  getNearby: () => request<{ users: NearbyUser[] }>('/nearby'),

  // -- Undates --
  listUndates: () => request<{ undates: Undate[] }>('/undates'),
  createUndate: (target_id: number, venue_label?: string, latitude?: number, longitude?: number) =>
    request<{ undate_id: number; status: string }>('/undates', {
      method: 'POST',
      body: JSON.stringify({ target_id, venue_label, latitude, longitude }),
    }),
  undateAction: (undate_id: number, action: 'accept' | 'decline' | 'end') =>
    request<{ status: string }>(`/undates/${undate_id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),

  // -- Messages --
  getMessages: (undate_id: number) =>
    request<{ messages: Message[] }>(`/undates/${undate_id}/messages`),
  sendMessage: (undate_id: number, body: string) =>
    request<Message>(`/undates/${undate_id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  // -- Feedback --
  submitFeedback: (undate_id: number, rating: number, left_gracefully: boolean, comment?: string) =>
    request<{ status: string }>(`/undates/${undate_id}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ rating, left_gracefully, comment }),
    }),
  getFeedback: (undate_id: number) =>
    request<{ feedback: Feedback[] }>(`/undates/${undate_id}/feedback`),
};

// WebSocket URL helper for undate chat
export function undateWsUrl(undate_id: number): string {
  const wsBase = API_BASE.replace(/^http/, 'ws').replace(/\/api$/, '');
  return `${wsBase}/api/undates/${undate_id}/ws`;
}

// Expose API_BASE for the notifications module
export { API_BASE };
