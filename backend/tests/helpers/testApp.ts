import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app.js';

export interface TestContext {
  app: Express;
  dbPath: string;
  cleanup: () => void;
}

export function createTestApp(): TestContext {
  process.env.ADMIN_SECRET = 'test-admin-secret';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-test-'));
  const dbPath = path.join(dir, `test-${crypto.randomUUID()}.db`);
  const app = createApp({ dbPath });

  return {
    app,
    dbPath,
    cleanup: () => {
      const closeDb = app.locals.closeDb as (() => void) | undefined;
      if (closeDb) {
        closeDb();
      }
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export async function createUserToken(
  app: Express,
  overrides: { name?: string; email?: string; password?: string; isAdmin?: boolean } = {}
): Promise<{ token: string; userId: number; email: string }> {
  const unique = crypto.randomUUID().slice(0, 8);
  const email = overrides.email ?? `user-${unique}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: overrides.name ?? `User ${unique}`,
      email,
      password: overrides.password ?? 'Password123!',
      ...(overrides.isAdmin ? { adminSecret: process.env.ADMIN_SECRET } : {}),
    });

  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return {
    token: res.body.token as string,
    userId: res.body.user.id as number,
    email: res.body.user.email as string,
  };
}

export function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

export function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}
