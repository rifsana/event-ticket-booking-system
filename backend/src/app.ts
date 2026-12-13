import express, { Express } from 'express';
import cors from 'cors';
import { createDatabase } from './db/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';

export interface AppOptions {
  dbPath?: string;
  jwtSecret?: string;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const dbPath = options.dbPath || process.env.DATABASE_PATH || './data/event-booking.db';
  const db = createDatabase(dbPath);

  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, options.jwtSecret);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(db, eventRepository, bookingRepository);

  app.locals.db = db;
  app.locals.closeDb = () => {
    if (db.isOpen) {
      db.close();
    }
  };

  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventRouter(eventService, bookingService, authService));
  app.use('/api/bookings', createBookingRouter(bookingService, authService));

  app.use(errorHandler);

  return app;
}
