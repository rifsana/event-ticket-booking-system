import express, { Express } from 'express';
import cors from 'cors';
import { createDatabase } from './db/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { AuthService } from './services/authService.js';

export interface AppOptions {
  dbPath?: string;
  jwtSecret?: string;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const dbPath = options.dbPath || process.env.DATABASE_PATH || './data/event-booking.db';
  const db = createDatabase(dbPath);

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository, options.jwtSecret);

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

  app.use(errorHandler);

  return app;
}
