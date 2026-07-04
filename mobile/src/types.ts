// Core types shared between mobile and backend

export interface User {
  id: number;
  phone: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  age: number | null;
  gender: string | null;
  available: boolean;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface NearbyUser {
  id: number;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  age: number | null;
  gender: string | null;
  latitude: number;
  longitude: number;
  distance_meters: number;
}

export type UndateStatus = 'pending' | 'accepted' | 'active' | 'declined' | 'completed' | 'expired';

export interface Undate {
  id: number;
  requester_id: number;
  target_id: number;
  status: UndateStatus;
  duration_seconds: number;
  started_at: string | null;
  expires_at: string | null;
  ended_by: number | null;
  venue_label: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  requester_name: string;
  requester_avatar: string | null;
  target_name: string;
  target_avatar: string | null;
}

export interface Message {
  id: number;
  undate_id: number;
  sender_id: number;
  body: string;
  created_at: string;
  sender_name: string;
  sender_avatar: string | null;
}

export interface Feedback {
  id: number;
  undate_id: number;
  reviewer_id: number;
  rating: number;
  left_gracefully: boolean;
  comment: string | null;
  created_at: string;
  reviewer_name: string;
}

export interface VerifyResponse {
  verified: boolean;
  token: string;
  user_id: number;
}
