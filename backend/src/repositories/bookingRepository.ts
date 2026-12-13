import type { DatabaseSync } from 'node:sqlite';
import type { BookingRecord, BookingStatus } from '../types/index.js';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

export interface UserBookingView extends BookingRecord {
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
}

interface UserBookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
}

function mapRowToBooking(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingRecord | null {
    const row = this.db
      .prepare(
        'SELECT id, user_id, event_id, tickets, total_price, status, booked_at, cancelled_at FROM bookings WHERE id = ?'
      )
      .get(id) as BookingRow | undefined;
    return row ? mapRowToBooking(row) : null;
  }

  findByUserIdWithEvent(userId: number): UserBookingView[] {
    const rows = this.db
      .prepare(
        `SELECT
          b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.status, b.booked_at, b.cancelled_at,
          e.event_code, e.name AS event_name, e.venue, e.category, e.date_time, e.ticket_price
        FROM bookings b
        INNER JOIN events e ON e.id = b.event_id
        WHERE b.user_id = ?
        ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as unknown as UserBookingJoinRow[];

    return rows.map((row) => ({
      ...mapRowToBooking(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
    }));
  }

  create(params: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
  }): BookingRecord {
    const bookedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at, cancelled_at)
         VALUES (?, ?, ?, ?, 'confirmed', ?, NULL)`
      )
      .run(params.userId, params.eventId, params.tickets, params.totalPrice, bookedAt);

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord {
    const cancelledAt = new Date().toISOString();
    this.db
      .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?")
      .run(cancelledAt, id);

    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Failed to load cancelled booking');
    }
    return updated;
  }
}
