import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: number) => Promise<void>;
}

export function MyBookingsView({ bookings, loading, onCancelBooking }: MyBookingsViewProps) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          My Bookings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          View your ticket confirmations and cancel upcoming reservations before the event starts.
        </p>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-10 text-center text-slate-400 text-sm">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-12 text-center">
          <Ticket className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white">No bookings yet</h2>
          <p className="text-sm text-slate-400 mt-1">
            Browse upcoming events and reserve your first ticket.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-400">
                      {booking.eventCode}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white">{booking.eventName}</h3>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      <span>{formatEventDateTime(booking.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-indigo-400" />
                      <span>{booking.venue}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} · Booked{' '}
                      {new Date(booking.bookedAt).toLocaleDateString()}
                    </div>
                    <div className="text-lg font-extrabold font-mono text-white">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(booking.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-300 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
