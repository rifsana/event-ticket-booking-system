import type { BookingItem, EventItem, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return requestJson<AuthResult>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return requestJson<AuthResult>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return requestJson<{ user: User }>('/api/auth/me', { method: 'GET' }, token);
  },

  getEvents(token: string, includePast = false) {
    const qs = includePast ? '?includePast=true' : '';
    return requestJson<{ events: EventItem[] }>(`/api/events${qs}`, { method: 'GET' }, token);
  },

  searchEvents(token: string, params: EventSearchParams) {
    const query = new URLSearchParams();
    if (params.name?.trim()) query.set('name', params.name.trim());
    if (params.venue?.trim()) query.set('venue', params.venue.trim());
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.startDate) query.set('startDate', new Date(params.startDate).toISOString());
    if (params.endDate) query.set('endDate', new Date(`${params.endDate}T23:59:59`).toISOString());
    if (params.minPrice !== undefined && params.minPrice !== '') query.set('minPrice', params.minPrice);
    if (params.maxPrice !== undefined && params.maxPrice !== '') query.set('maxPrice', params.maxPrice);
    if (params.includePast) query.set('includePast', 'true');

    const qs = query.toString();
    return requestJson<{ events: EventItem[] }>(
      qs ? `/api/events/search?${qs}` : '/api/events',
      { method: 'GET' },
      token
    );
  },

  createEvent(
    token: string,
    payload: Omit<EventItem, 'id'>
  ) {
    return requestJson<{ event: EventItem }>(
      '/api/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    id: number,
    payload: Partial<Omit<EventItem, 'id'>>
  ) {
    return requestJson<{ event: EventItem }>(
      `/api/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: number) {
    return requestJson<{ message: string }>(`/api/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, eventId: number, seats: number) {
    return requestJson<{ event: EventItem }>(
      `/api/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(token: string, eventId: number, tickets: number) {
    return requestJson<{ booking: BookingItem; seatsAvailable: number }>(
      `/api/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string) {
    return requestJson<{ bookings: BookingItem[] }>('/api/bookings/me', { method: 'GET' }, token);
  },

  cancelBooking(token: string, bookingId: number) {
    return requestJson<{ booking: BookingItem; seatsAvailable: number }>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};
