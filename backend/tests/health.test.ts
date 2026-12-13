import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createTestApp, type TestContext } from './helpers/testApp.js';

describe('Health endpoint', () => {
  let ctx: TestContext;

  afterEach(() => {
    ctx?.cleanup();
  });

  it('returns 200 ok', async () => {
    ctx = createTestApp();
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
