import { Router, type NextFunction, type Response } from 'express';
import {
  createAuthenticateMiddleware,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.js';
import type { AuthService } from '../services/authService.js';

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(authService);

  router.post('/register', async (req, res: Response, next: NextFunction) => {
    try {
      const result = await authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res: Response, next: NextFunction) => {
    try {
      const result = await authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = authService.getCurrentUser(req.user!.userId);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
