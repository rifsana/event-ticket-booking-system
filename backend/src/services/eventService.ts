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

function parseOptionalStringFilter(value: unknown, lowercase = false): string | undefined {
  if (typeof value !== 'string' || !value.trim()) {
    return undefined;
  }
  const trimmed = value.trim();
  return lowercase ? trimmed.toLowerCase() : trimmed;
}

function parseOptionalPriceFilter(value: unknown, label: string): number | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new ValidationError(`${label} must be a non-negative number`);
  }
  return parsed;
}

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

    this.ensureUniqueEventCode(data.eventCode);
    return this.eventRepository.create(data);
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    return this.eventRepository.findUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(query: Record<string, unknown>): EventRecord[] {
    const filters: EventSearchFilters = {
      nowIso: new Date().toISOString(),
      includePast: query.includePast === 'true',
      q: parseOptionalStringFilter(query.q),
      name: parseOptionalStringFilter(query.name),
      venue: parseOptionalStringFilter(query.venue),
      category: parseOptionalStringFilter(query.category, true),
      startDate:
        typeof query.startDate === 'string' && query.startDate.trim()
          ? parseValidIsoDate(query.startDate, 'Start date')
          : undefined,
      endDate:
        typeof query.endDate === 'string' && query.endDate.trim()
          ? parseValidIsoDate(query.endDate, 'End date')
          : undefined,
      minPrice: parseOptionalPriceFilter(query.minPrice, 'Minimum price'),
      maxPrice: parseOptionalPriceFilter(query.maxPrice, 'Maximum price'),
    };

    return this.eventRepository.search(filters);
  }

  updateEvent(id: number, input: Record<string, unknown>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }

    const changes = this.buildUpdateChanges(id, input);
    return this.eventRepository.update(id, existing, changes);
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }
  }

  private ensureUniqueEventCode(eventCode: string, excludeEventId?: number): void {
    const owner = this.eventRepository.findByEventCode(eventCode);
    if (owner && owner.id !== excludeEventId) {
      throw new ConflictError(`An event with event code "${eventCode}" already exists`);
    }
  }

  private buildUpdateChanges(id: number, input: Record<string, unknown>): UpdateEventData {
    const changes: UpdateEventData = {};
    if (input.eventCode !== undefined) {
      changes.eventCode = requireNonEmptyString(input.eventCode, 'Event code');
      this.ensureUniqueEventCode(changes.eventCode, id);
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
    return changes;
  }
}
