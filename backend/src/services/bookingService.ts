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
      const event = this.requireEvent(eventId);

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

      const updatedEvent = this.eventRepository.decrementSeats(eventId, tickets);
      if (!updatedEvent) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
      });

      return {
        booking,
        seatsAvailable: updatedEvent.seatsAvailable,
      };
    });
  }

  addSeats(eventId: number, seatsInput: unknown): EventRecord {
    const seats = parsePositiveInt(seatsInput, 'Seats');

    return runInTransaction(this.db, () => {
      this.requireEvent(eventId);
      return this.eventRepository.incrementSeats(eventId, seats);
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

      const event = this.requireEvent(booking.eventId);
      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelledBooking = this.bookingRepository.markCancelled(bookingId);
      const updatedEvent = this.eventRepository.incrementSeats(booking.eventId, booking.tickets);

      return {
        booking: cancelledBooking,
        seatsAvailable: updatedEvent.seatsAvailable,
      };
    });
  }

  private requireEvent(eventId: number): EventRecord {
    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError(`Event with ID ${eventId} was not found`);
    }
    return event;
  }
}
