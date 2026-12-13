import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Express } from 'express';
import { createApp } from '../../src/app.js';

export interface TestContext {
  app: Express;
  dbPath: string;
  cleanup: () => void;
}

export function createTestApp(): TestContext {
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
