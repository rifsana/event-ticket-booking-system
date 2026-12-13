import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import {
  EventRepository,
  type CreateEventData,
  type EventSearchFilters,
  type UpdateEventData,
} from '../repositories/eventRepository.js';
import type { EventRecord } from '../types/index.js';
import {
  parseNonNegativeInt,
  parseNonNegativeNumber,
  parseValidIsoDate,
  requireNonEmptyString,
} from '../utils/validators.js';

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: Record<string, unknown>): EventRecord {
    const data: CreateEventData = {
      eventCode: requireNonEmptyString(input.eventCode, 'Event code'),
      name: requireNonEmptyString(input.name, 'Event name'),
      venue: requireNonEmptyString(input.venue, 'Venue'),
      category: requireNonEmptyString(input.category, 'Category').toLowerCase(),
      dateTime: parseValidIsoDate(input.dateTime, 'Date and time'),
      ticketPrice: parseNonNegativeNumber(input.ticketPrice, 'Ticket price'),
      seatsAvailable: parseNonNegativeInt(input.seatsAvailable, 'Seats available'),
      description: typeof input.description === 'string' ? input.description.trim() : '',
    };

    const existing = this.eventRepository.findByEventCode(data.eventCode);
    if (existing) {
      throw new ConflictError(`An event with event code "${data.eventCode}" already exists`);
    }

    return this.eventRepository.create(data);
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    return this.eventRepository.findUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(query: Record<string, unknown>): EventRecord[] {
    const filters: EventSearchFilters = {
      nowIso: new Date().toISOString(),
      includePast: query.includePast === 'true',
    };

    if (typeof query.q === 'string' && query.q.trim()) {
      filters.q = query.q.trim();
    }
    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim().toLowerCase();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = parseValidIsoDate(query.startDate, 'Start date');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = parseValidIsoDate(query.endDate, 'End date');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new ValidationError('Minimum price must be a non-negative number');
      }
      filters.minPrice = min;
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new ValidationError('Maximum price must be a non-negative number');
      }
      filters.maxPrice = max;
    }

    return this.eventRepository.search(filters);
  }

  updateEvent(id: number, input: Record<string, unknown>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }

    const changes: UpdateEventData = {};
    if (input.eventCode !== undefined) {
      changes.eventCode = requireNonEmptyString(input.eventCode, 'Event code');
      const codeOwner = this.eventRepository.findByEventCode(changes.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`An event with event code "${changes.eventCode}" already exists`);
      }
    }
    if (input.name !== undefined) {
      changes.name = requireNonEmptyString(input.name, 'Event name');
    }
    if (input.venue !== undefined) {
      changes.venue = requireNonEmptyString(input.venue, 'Venue');
    }
    if (input.category !== undefined) {
      changes.category = requireNonEmptyString(input.category, 'Category').toLowerCase();
    }
    if (input.dateTime !== undefined) {
      changes.dateTime = parseValidIsoDate(input.dateTime, 'Date and time');
    }
    if (input.ticketPrice !== undefined) {
      changes.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    }
    if (input.seatsAvailable !== undefined) {
      changes.seatsAvailable = parseNonNegativeInt(input.seatsAvailable, 'Seats available');
    }
    if (input.description !== undefined) {
      if (typeof input.description !== 'string') {
        throw new ValidationError('Description must be a string');
      }
      changes.description = input.description.trim();
    }

    return this.eventRepository.update(id, existing, changes);
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }
  }
}
