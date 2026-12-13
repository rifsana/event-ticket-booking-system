import { Plus, RotateCcw, Search } from 'lucide-react';
import type { EventSearchParams } from '../api/client';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'] as const;

interface EventFiltersProps {
  filters: EventSearchParams;
  isAdmin: boolean;
  onChange: (next: EventSearchParams) => void;
  onSearch: () => void;
  onReset: () => void;
  onOpenCreate: () => void;
}

export function EventFilters({
  filters,
  isAdmin,
  onChange,
  onSearch,
  onReset,
  onOpenCreate,
}: EventFiltersProps) {
  return (
    <section className="rounded-3xl bg-slate-900/75 border border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Upcoming Events
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse live experiences, filter by category, date, or price range, and lock in your seats.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 text-sm transition shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((category) => {
          const active = (filters.category || 'all') === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onChange({ ...filters, category })}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                active
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {category === 'all' ? 'All Categories' : category}
            </button>
          );
        })}

        {isAdmin && (
          <label className="ml-auto inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(filters.includePast)}
              onChange={(e) => onChange({ ...filters, includePast: e.target.checked })}
              className="rounded border-slate-700 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
            />
            Include past events
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="block text-[11px] font-semibold text-slate-400 mb-1">
            Event Name
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-name"
              type="text"
              value={filters.name || ''}
              onChange={(e) => onChange({ ...filters, name: e.target.value })}
              placeholder="Search by event name..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-[11px] font-semibold text-slate-400 mb-1">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue || ''}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
            placeholder="Any venue"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="filter-start" className="block text-[11px] font-semibold text-slate-400 mb-1">
            From Date
          </label>
          <input
            id="filter-start"
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="filter-end" className="block text-[11px] font-semibold text-slate-400 mb-1">
            To Date
          </label>
          <input
            id="filter-end"
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="block text-[11px] font-semibold text-slate-400 mb-1">
              Min $
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              value={filters.minPrice || ''}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              placeholder="0"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-[11px] font-semibold text-slate-400 mb-1">
              Max $
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              value={filters.maxPrice || ''}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              placeholder="500"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={onSearch}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
        >
          <Search className="w-3.5 h-3.5" />
          Apply Filters
        </button>
      </div>
    </section>
  );
}
