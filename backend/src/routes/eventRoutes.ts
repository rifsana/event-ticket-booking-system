import { Router, type NextFunction, type Response } from 'express';
import {
  createAuthenticateMiddleware,
  requireAdmin,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.js';
import type { AuthService } from '../services/authService.js';
import type { BookingService } from '../services/bookingService.js';
import type { EventService } from '../services/eventService.js';
import { parseRouteId } from '../utils/validators.js';

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
  authService: AuthService
): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(authService);

  router.use(authenticate);

  router.get('/', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = eventService.listUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  // Must precede /:id so "search" is not parsed as an ID
  router.get('/search', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const query = {
        ...req.query,
        includePast: req.query.includePast === 'true' && req.user?.role === 'admin' ? 'true' : 'false',
      };
      const events = eventService.searchEvents(query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const event = eventService.createEvent((req.body ?? {}) as Record<string, unknown>);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parseRouteId(req.params.id, 'event');
      const event = eventService.updateEvent(id, (req.body ?? {}) as Record<string, unknown>);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parseRouteId(req.params.id, 'event');
      eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/book', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const eventId = parseRouteId(req.params.id, 'event');
      const result = bookingService.bookTickets(req.user!.userId, eventId, req.body?.tickets);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const eventId = parseRouteId(req.params.id, 'event');
        const event = bookingService.addSeats(eventId, req.body?.seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
