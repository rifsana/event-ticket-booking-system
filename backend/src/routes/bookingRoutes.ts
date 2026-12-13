import { Router, type NextFunction, type Response } from 'express';
import {
  createAuthenticateMiddleware,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.js';
import type { AuthService } from '../services/authService.js';
import type { BookingService } from '../services/bookingService.js';
import { parseRouteId } from '../utils/validators.js';

export function createBookingRouter(
  bookingService: BookingService,
  authService: AuthService
): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(authService);

  router.use(authenticate);

  router.get('/me', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookingId = parseRouteId(req.params.id, 'booking');
      const result = bookingService.cancelBooking(req.user!.userId, bookingId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
