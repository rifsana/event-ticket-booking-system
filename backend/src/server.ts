import 'dotenv/config';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from './app.js';
import { seedDatabase } from './db/seedData.js';

const PORT = Number(process.env.PORT || 4000);
const app = createApp();
const db = app.locals.db as DatabaseSync;

async function start() {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (countRow.count === 0) {
    await seedDatabase(db);
    console.log('Initialized empty database with demo users and sample upcoming events.');
  }

  app.listen(PORT, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
