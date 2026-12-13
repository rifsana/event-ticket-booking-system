import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import type { BookingItem } from '../src/types';

function futureIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('EventFlow SPA', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders Sign In and Register forms when unauthenticated and logs in a user', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login')) {
        return jsonResponse({
          token: 'jwt-user',
          user: { id: 2, name: 'Alex Rivera', email: 'alex@eventflow.com', role: 'user' },
        });
      }
      if (url.endsWith('/api/auth/me')) {
        return jsonResponse({
          user: { id: 2, name: 'Alex Rivera', email: 'alex@eventflow.com', role: 'user' },
        });
      }
      if (url.endsWith('/api/events')) {
        return jsonResponse({
          events: [
            {
              id: 1,
              eventCode: 'CON-01',
              name: 'Aurora Symphony',
              venue: 'Grand Hall',
              category: 'concert',
              dateTime: futureIso(5),
              ticketPrice: 80,
              seatsAvailable: 25,
              description: 'Live concert',
            },
          ],
        });
      }
      return jsonResponse({ bookings: [] });
    });

    render(<App />);

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await user.type(screen.getByLabelText(/email/i), 'alex@eventflow.com');
    await user.type(screen.getByLabelText(/password/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /sign in to eventflow/i }));

    await waitFor(() => {
      expect(screen.getByText('Aurora Symphony')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalled();
  });

  it('disables Book button for sold-out or past events and allows booking available events', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventflow_token', 'jwt-user');
    localStorage.setItem(
      'eventflow_user',
      JSON.stringify({ id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' })
    );

    const upcomingEvent = {
      id: 1,
      eventCode: 'CON-01',
      name: 'Aurora Symphony',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 50,
      seatsAvailable: 10,
      description: 'Live concert',
    };
    const soldOutEvent = {
      id: 2,
      eventCode: 'CON-02',
      name: 'Midnight Jazz',
      venue: 'Blue Note',
      category: 'concert',
      dateTime: futureIso(8),
      ticketPrice: 40,
      seatsAvailable: 0,
      description: 'Sold out gig',
    };
    const pastEvent = {
      id: 3,
      eventCode: 'PAST-01',
      name: 'Yesterday Show',
      venue: 'Old Theatre',
      category: 'theatre',
      dateTime: pastIso(1),
      ticketPrice: 30,
      seatsAvailable: 12,
      description: 'Started already',
    };

    let currentEvents = [upcomingEvent, soldOutEvent, pastEvent];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return jsonResponse({ user: { id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' } });
      }
      if (url.endsWith('/api/events') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({ events: currentEvents });
      }
      if (url.endsWith('/api/events/1/book')) {
        currentEvents = [{ ...upcomingEvent, seatsAvailable: 8 }, soldOutEvent, pastEvent];
        return jsonResponse(
          {
            booking: { id: 10, userId: 2, eventId: 1, tickets: 2, totalPrice: 100, status: 'confirmed' },
            seatsAvailable: 8,
          },
          201
        );
      }
      return jsonResponse({ bookings: [] });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Aurora Symphony')).toBeInTheDocument();
    });

    const bookBtn = screen.getByRole('button', { name: /^book$/i });
    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    const endedBtn = screen.getByRole('button', { name: /event ended/i });

    expect(bookBtn).toBeEnabled();
    expect(soldOutBtn).toBeDisabled();
    expect(endedBtn).toBeDisabled();

    await user.click(bookBtn);
    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '2');
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/8 seats left/i)).toBeInTheDocument();
    });
  });

  it('filters events using search criteria', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventflow_token', 'jwt-user');
    localStorage.setItem(
      'eventflow_user',
      JSON.stringify({ id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' })
    );

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return jsonResponse({ user: { id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' } });
      }
      if (url.includes('/api/events/search')) {
        return jsonResponse({
          events: [
            {
              id: 2,
              eventCode: 'TECH-01',
              name: 'Systems Summit',
              venue: 'Convention Center',
              category: 'conference',
              dateTime: futureIso(10),
              ticketPrice: 199,
              seatsAvailable: 50,
              description: 'Tech conference',
            },
          ],
        });
      }
      return jsonResponse({
        events: [
          {
            id: 1,
            eventCode: 'CON-01',
            name: 'Aurora Symphony',
            venue: 'Grand Hall',
            category: 'concert',
            dateTime: futureIso(5),
            ticketPrice: 80,
            seatsAvailable: 25,
            description: 'Live concert',
          },
        ],
      });
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('Aurora Symphony')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event name/i), 'Systems');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(screen.getByText('Systems Summit')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/events/search?name=Systems'),
      expect.anything()
    );
  });

  it('shows My Bookings page and allows cancelling an upcoming confirmed booking', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventflow_token', 'jwt-user');
    localStorage.setItem(
      'eventflow_user',
      JSON.stringify({ id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' })
    );

    let bookings: BookingItem[] = [
      {
        id: 10,
        userId: 2,
        eventId: 1,
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        eventCode: 'CON-01',
        eventName: 'Aurora Symphony',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return jsonResponse({ user: { id: 2, name: 'Alex', email: 'alex@eventflow.com', role: 'user' } });
      }
      if (url.endsWith('/api/events')) {
        return jsonResponse({ events: [] });
      }
      if (url.endsWith('/api/bookings/me')) {
        return jsonResponse({ bookings });
      }
      if (url.endsWith('/api/bookings/10/cancel')) {
        bookings = [{ ...bookings[0], status: 'cancelled', cancelledAt: new Date().toISOString() }];
        return jsonResponse({ booking: bookings[0], seatsAvailable: 10 });
      }
      return jsonResponse({});
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /my bookings/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('Aurora Symphony')).toBeInTheDocument();
    });

    const cancelBtn = screen.getByRole('button', { name: /cancel booking/i });
    await user.click(cancelBtn);

    await waitFor(() => {
      expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
    });
  });

  it('displays Admin event management controls only for admin users', async () => {
    localStorage.setItem('eventflow_token', 'jwt-admin');
    localStorage.setItem(
      'eventflow_user',
      JSON.stringify({ id: 1, name: 'Admin', email: 'admin@eventflow.com', role: 'admin' })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return jsonResponse({ user: { id: 1, name: 'Admin', email: 'admin@eventflow.com', role: 'admin' } });
      }
      if (url.includes('/api/events')) {
        return jsonResponse({
          events: [
            {
              id: 1,
              eventCode: 'CON-01',
              name: 'Aurora Symphony',
              venue: 'Grand Hall',
              category: 'concert',
              dateTime: futureIso(5),
              ticketPrice: 50,
              seatsAvailable: 10,
              description: 'Live concert',
            },
          ],
        });
      }
      return jsonResponse({ bookings: [] });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
