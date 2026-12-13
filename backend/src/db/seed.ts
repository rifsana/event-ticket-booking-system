import 'dotenv/config';
import { createDatabase } from './database.js';
import { seedDatabase } from './seedData.js';

async function main() {
  const dbPath = process.env.DATABASE_PATH || './data/event-booking.db';
  const db = createDatabase(dbPath);
  try {
    const result = await seedDatabase(db);
    console.log(
      `Seed complete (${dbPath}): ${result.usersSeeded} user(s), ${result.eventsSeeded} event(s) created.`
    );
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
