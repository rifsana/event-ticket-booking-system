import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency } from '../utils/formatters';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const numericTickets = Number(tickets);
  const validCount =
    Number.isInteger(numericTickets) && numericTickets >= 1 && numericTickets <= event.seatsAvailable;
  const totalPrice = Number.isFinite(numericTickets) && numericTickets > 0
    ? event.ticketPrice * numericTickets
    : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validCount) {
      setError(`Enter a whole number between 1 and ${event.seatsAvailable}`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, numericTickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="font-mono text-xs text-indigo-400">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-xl font-bold text-white mt-0.5">
              Book Tickets — {event.name}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {event.venue} · {event.seatsAvailable} seats available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ticket-count" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Number of Tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Total Amount</div>
              <div className="text-xs text-slate-500">
                ${event.ticketPrice.toFixed(2)} × {Number.isFinite(numericTickets) ? numericTickets : 0}
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-white">
              {formatCurrency(totalPrice)}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-800 text-sm font-semibold text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
