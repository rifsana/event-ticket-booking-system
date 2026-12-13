import { describe, it, expect, afterEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { seedDatabase } from '../src/db/seedData.js';
import { createTestApp, type TestContext } from './helpers/testApp.js';

describe('Database Seeding', () => {
  let ctx: TestContext;

  afterEach(() => {
    ctx?.cleanup();
  });

  it('seeds demo users and events idempotently without duplicating records', async () => {
    ctx = createTestApp();
    const db = ctx.app.locals.db as DatabaseSync;

    const firstRun = await seedDatabase(db);
    expect(firstRun.usersSeeded).toBe(2);
    expect(firstRun.eventsSeeded).toBe(6);

    const secondRun = await seedDatabase(db);
    expect(secondRun.usersSeeded).toBe(0);
    expect(secondRun.eventsSeeded).toBe(0);
  });
});
