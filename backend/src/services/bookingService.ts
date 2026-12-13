import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';
import { BookingRepository, type UserBookingView } from '../repositories/bookingRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';
import type { BookingRecord, EventRecord } from '../types/index.js';
import { parsePositiveInt } from '../utils/validators.js';

export interface BookTicketsResult {
  booking: BookingRecord;
  seatsAvailable: number;
}

export interface CancelBookingResult {
  booking: BookingRecord;
  seatsAvailable: number;
}

export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly eventRepository: EventRepository,
    private readonly bookingRepository: BookingRepository
  ) {}

  bookTickets(userId: number, eventId: number, ticketsInput: unknown): BookTicketsResult {
    const tickets = parsePositiveInt(ticketsInput, 'Tickets');

    return runInTransaction(this.db, () => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError(`Event with ID ${eventId} was not found`);
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for a past or already started event');
      }

      if (event.seatsAvailable < tickets) {
        throw new ValidationError(
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${event.seatsAvailable} seat(s) available`
        );
      }

      const now = new Date().toISOString();
      const seatUpdate = this.db
        .prepare(
          'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ?'
        )
        .run(tickets, now, eventId, tickets);

      if (Number(seatUpdate.changes) === 0) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
      });

      const updatedEvent = this.eventRepository.findById(eventId)!;
      return {
        booking,
        seatsAvailable: updatedEvent.seatsAvailable,
      };
    });
  }

  addSeats(eventId: number, seatsInput: unknown): EventRecord {
    const seats = parsePositiveInt(seatsInput, 'Seats');

    return runInTransaction(this.db, () => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError(`Event with ID ${eventId} was not found`);
      }

      const now = new Date().toISOString();
      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
        .run(seats, now, eventId);

      return this.eventRepository.findById(eventId)!;
    });
  }

  getUserBookings(userId: number): UserBookingView[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(userId: number, bookingId: number): CancelBookingResult {
    return runInTransaction(this.db, () => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError(`Booking with ID ${bookingId} was not found`);
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('This booking is already cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event was not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelledBooking = this.bookingRepository.markCancelled(bookingId);
      const now = new Date().toISOString();
      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
        .run(booking.tickets, now, booking.eventId);

      const updatedEvent = this.eventRepository.findById(booking.eventId)!;
      return {
        booking: cancelledBooking,
        seatsAvailable: updatedEvent.seatsAvailable,
      };
    });
  }
}
