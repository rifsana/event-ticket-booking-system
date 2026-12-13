import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { EventItem } from '../types';

interface ConfirmDeleteModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (event: EventItem) => Promise<void>;
}

export function ConfirmDeleteModal({ event, onClose, onConfirm }: ConfirmDeleteModalProps) {
  const [deleting, setDeleting] = useState(false);

  async function handleConfirm() {
    setDeleting(true);
    try {
      await onConfirm(event);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delete confirmation"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="text-lg font-bold text-white">Delete Event?</h2>
        <p className="text-sm text-slate-400 mt-1">
          Are you sure you want to delete <span className="text-white font-semibold">{event.name}</span> (
          <span className="font-mono text-xs">{event.eventCode}</span>)? Existing bookings for this event will also be removed.
        </p>

        <div className="flex justify-end gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-800 text-sm font-semibold text-slate-300 hover:text-white"
          >
            Keep Event
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleConfirm()}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-sm font-semibold text-white"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
