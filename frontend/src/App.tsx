import { useCallback, useEffect, useState } from 'react';
import { api, type EventSearchParams } from './api/client';
import { AddSeatsModal } from './components/AddSeatsModal';
import { AdminEventModal } from './components/AdminEventModal';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar } from './components/Navbar';
import type { BookingItem, EventItem, User } from './types';

const TOKEN_KEY = 'eventflow_token';
const USER_KEY = 'eventflow_user';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  includePast: false,
};

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setBookings([]);
    setBanner(null);
  }, []);

  const loadEvents = useCallback(
    async (activeToken: string, activeFilters: EventSearchParams) => {
      setLoadingEvents(true);
      try {
        const hasFilters = Boolean(
          activeFilters.name?.trim() ||
            activeFilters.venue?.trim() ||
            (activeFilters.category && activeFilters.category !== 'all') ||
            activeFilters.startDate ||
            activeFilters.endDate ||
            activeFilters.minPrice ||
            activeFilters.maxPrice
        );
        const data = hasFilters
          ? await api.searchEvents(activeToken, activeFilters)
          : await api.getEvents(activeToken, Boolean(activeFilters.includePast));
        setEvents(data.events);
      } catch (err) {
        setBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Could not load events',
        });
      } finally {
        setLoadingEvents(false);
      }
    },
    []
  );

  const loadBookings = useCallback(async (activeToken: string) => {
    setLoadingBookings(true);
    try {
      const data = await api.getMyBookings(activeToken);
      setBookings(data.bookings);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not load bookings',
      });
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    api
      .getMe(token)
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        }
      })
      .catch(() => {
        handleLogout();
      });
  }, [token, handleLogout]);

  useEffect(() => {
    if (!token) return;
    if (activeTab === 'events') {
      void loadEvents(token, filters);
    } else {
      void loadBookings(token);
    }
  }, [token, activeTab, loadEvents, loadBookings]);

  function handleAuthSuccess(newToken: string, newUser: User) {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setActiveTab('events');
    setBanner(null);
  }

  async function handleBookTickets(eventId: number, tickets: number) {
    if (!token) return;
    const result = await api.bookTickets(token, eventId, tickets);
    setBanner({
      type: 'success',
      text: `Booking confirmed for ${tickets} ticket(s). ${result.seatsAvailable} seat(s) remaining.`,
    });
    await loadEvents(token, filters);
  }

  async function handleCancelBooking(bookingId: number) {
    if (!token) return;
    try {
      await api.cancelBooking(token, bookingId);
      setBanner({ type: 'success', text: 'Booking cancelled and seats restored.' });
      await loadBookings(token);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to cancel booking',
      });
    }
  }

  async function handleSaveEvent(payload: Omit<EventItem, 'id'>, existingId?: number) {
    if (!token) return;
    if (existingId) {
      await api.updateEvent(token, existingId, payload);
      setBanner({ type: 'success', text: `Updated "${payload.name}".` });
    } else {
      await api.createEvent(token, payload);
      setBanner({ type: 'success', text: `Created "${payload.name}".` });
    }
    await loadEvents(token, filters);
  }

  async function handleDeleteEvent(event: EventItem) {
    if (!token) return;
    try {
      await api.deleteEvent(token, event.id);
      setBanner({ type: 'success', text: `Deleted "${event.name}".` });
      await loadEvents(token, filters);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete event',
      });
    }
  }

  async function handleAddSeats(eventId: number, seats: number) {
    if (!token) return;
    const res = await api.addSeats(token, eventId, seats);
    setBanner({
      type: 'success',
      text: `Added ${seats} seat(s). Updated capacity: ${res.event.seatsAvailable} seats.`,
    });
    await loadEvents(token, filters);
  }

  if (!token || !user) {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setBanner(null);
          setActiveTab(tab);
        }}
        onLogout={handleLogout}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {banner && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3 text-sm font-medium border flex items-center justify-between ${
              banner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'events' ? (
          <>
            <EventFilters
              filters={filters}
              isAdmin={isAdmin}
              onChange={(next) => {
                setFilters(next);
                if (next.category !== filters.category || next.includePast !== filters.includePast) {
                  void loadEvents(token, next);
                }
              }}
              onSearch={() => void loadEvents(token, filters)}
              onReset={() => {
                setFilters(INITIAL_FILTERS);
                void loadEvents(token, INITIAL_FILTERS);
              }}
              onOpenCreate={() => setShowCreateModal(true)}
            />

            {loadingEvents ? (
              <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-12 text-center text-slate-400 text-sm">
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-12 text-center">
                <h2 className="text-lg font-bold text-white">No matching events found</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Try clearing your search filters or check back for newly added dates.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={isAdmin}
                    onBook={setBookingEvent}
                    onEdit={setEditingEvent}
                    onDelete={setDeletingEvent}
                    onAddSeats={setAddSeatsEvent}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <MyBookingsView
            bookings={bookings}
            loading={loadingBookings}
            onCancelBooking={handleCancelBooking}
          />
        )}
      </main>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookTickets}
        />
      )}

      {(showCreateModal || editingEvent) && (
        <AdminEventModal
          initialEvent={editingEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
          onSubmit={handleSaveEvent}
        />
      )}

      {addSeatsEvent && (
        <AddSeatsModal
          event={addSeatsEvent}
          onClose={() => setAddSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}

      {deletingEvent && (
        <ConfirmDeleteModal
          event={deletingEvent}
          onClose={() => setDeletingEvent(null)}
          onConfirm={handleDeleteEvent}
        />
      )}
    </div>
  );
}

export default App;
