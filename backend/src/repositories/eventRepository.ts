import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { EventRecord } from '../types/index.js';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
}

export type UpdateEventData = Partial<CreateEventData>;

function mapRowToEvent(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const EVENT_COLUMNS = `
  id, event_code, name, venue, category, date_time,
  ticket_price, seats_available, description, created_at, updated_at
`;

export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`)
      .get(id) as EventRow | undefined;
    return row ? mapRowToEvent(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE event_code = ?`)
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? mapRowToEvent(row) : null;
  }

  findUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const sql = includePast
      ? `SELECT ${EVENT_COLUMNS} FROM events ORDER BY date_time ASC`
      : `SELECT ${EVENT_COLUMNS} FROM events WHERE date_time > ? ORDER BY date_time ASC`;
    const rows = (includePast
      ? this.db.prepare(sql).all()
      : this.db.prepare(sql).all(nowIso)) as unknown as EventRow[];
    return rows.map(mapRowToEvent);
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }
    if (filters.q) {
      const pattern = `%${filters.q.toLowerCase()}%`;
      conditions.push('(LOWER(name) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(event_code) LIKE ?)');
      params.push(pattern, pattern, pattern);
    }
    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as unknown as EventRow[];

    return rows.map(mapRowToEvent);
  }

  create(data: CreateEventData): EventRecord {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time,
          ticket_price, seats_available, description, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.dateTime,
        data.ticketPrice,
        data.seatsAvailable,
        data.description,
        now,
        now
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created event');
    }
    return created;
  }

  update(id: number, existing: EventRecord, changes: UpdateEventData): EventRecord {
    const now = new Date().toISOString();
    const merged: CreateEventData = {
      eventCode: changes.eventCode ?? existing.eventCode,
      name: changes.name ?? existing.name,
      venue: changes.venue ?? existing.venue,
      category: changes.category ?? existing.category,
      dateTime: changes.dateTime ?? existing.dateTime,
      ticketPrice: changes.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: changes.seatsAvailable ?? existing.seatsAvailable,
      description: changes.description ?? existing.description,
    };

    this.db
      .prepare(
        `UPDATE events SET
          event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
          ticket_price = ?, seats_available = ?, description = ?, updated_at = ?
        WHERE id = ?`
      )
      .run(
        merged.eventCode,
        merged.name,
        merged.venue,
        merged.category,
        merged.dateTime,
        merged.ticketPrice,
        merged.seatsAvailable,
        merged.description,
        now,
        id
      );

    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Failed to load updated event');
    }
    return updated;
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  decrementSeats(eventId: number, tickets: number): EventRecord | null {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ?'
      )
      .run(tickets, now, eventId, tickets);

    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(eventId);
  }

  incrementSeats(eventId: number, seats: number): EventRecord {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(seats, now, eventId);

    const updated = this.findById(eventId);
    if (!updated) {
      throw new Error('Failed to load event after seat increment');
    }
    return updated;
  }
}
