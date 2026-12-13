import { ValidationError } from '../errors/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireNonEmptyString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldLabel} is required`);
  }
  return value.trim();
}

export function requireValidEmail(value: unknown): string {
  const email = requireNonEmptyString(value, 'Email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new ValidationError('A valid email address is required');
  }
  return email;
}

export function parsePositiveInt(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 1`);
  }
  return value;
}

export function parseNonNegativeInt(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${fieldLabel} must be a non-negative whole number`);
  }
  return value;
}

export function parseNonNegativeNumber(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError(`${fieldLabel} must be a non-negative number`);
  }
  return Math.round(value * 100) / 100;
}

export function parseValidIsoDate(value: unknown, fieldLabel: string): string {
  const raw = requireNonEmptyString(value, fieldLabel);
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${fieldLabel} must be a valid date and time`);
  }
  return date.toISOString();
}

export function parseRouteId(rawId: unknown, resourceLabel = 'Resource'): number {
  const value = typeof rawId === 'string' ? rawId : '';
  const parsed = Number(value);
  if (!value || !Number.isInteger(parsed) || parsed < 1) {
    throw new ValidationError(`Invalid ${resourceLabel} ID`);
  }
  return parsed;
}
