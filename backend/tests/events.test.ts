import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import {
  createTestApp,
  createUserToken,
  futureIso,
  pastIso,
  type TestContext,
} from './helpers/testApp.js';

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestApp();
    adminToken = (await createUserToken(ctx.app, { isAdmin: true, email: 'admin@test.com' })).token;
    userToken = (await createUserToken(ctx.app, { isAdmin: false, email: 'user@test.com' })).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated access to GET /api/events and /api/events/search with 401', async () => {
      expect((await request(ctx.app).get('/api/events')).status).toBe(401);
      expect((await request(ctx.app).get('/api/events/search?name=Jazz')).status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const payload = {
        eventCode: 'CON-100',
        name: 'Indie Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 45,
        seatsAvailable: 100,
      };

      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(createRes.status).toBe(403);

      const adminCreate = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      const eventId = adminCreate.body.event?.id ?? 1;

      const updateRes = await request(ctx.app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event with all required fields', async () => {
      const dateTime = futureIso(14);
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2027-01',
          name: 'TypeScript Summit',
          venue: 'Moscone Center',
          category: 'conference',
          dateTime,
          ticketPrice: 199.5,
          seatsAvailable: 250,
          description: 'Annual TypeScript conference',
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2027-01',
        name: 'TypeScript Summit',
        venue: 'Moscone Center',
        category: 'conference',
        dateTime,
        ticketPrice: 199.5,
        seatsAvailable: 250,
        description: 'Annual TypeScript conference',
      });
      expect(res.body.event.id).toBeTypeOf('number');
    });

    it('rejects duplicate eventCode (case-insensitive) with 409', async () => {
      const base = {
        eventCode: 'EVT-UNIQUE-1',
        name: 'First Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 80,
      };
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(base);

      const dup = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, eventCode: 'evt-unique-1', name: 'Duplicate Code Event' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload (negative price, fractional seats, bad date) with 400', async () => {
      const invalidPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Venue',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: -10,
          seatsAvailable: 10,
        });
      expect(invalidPrice.status).toBe(400);

      const fractionalSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Venue',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 25,
          seatsAvailable: 10.5,
        });
      expect(fractionalSeats.status).toBe(400);

      const badDate = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-3',
          name: 'Bad Date',
          venue: 'Venue',
          category: 'sports',
          dateTime: 'not-a-date',
          ticketPrice: 25,
          seatsAvailable: 10,
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'PAST-01',
          name: 'Past Retro Gig',
          venue: 'Old Club',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 20,
          seatsAvailable: 50,
        },
        {
          eventCode: 'CON-01',
          name: 'Midnight Jazz Festival',
          venue: 'Symphony Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 120,
        },
        {
          eventCode: 'TECH-01',
          name: 'AI Builders Conference',
          venue: 'Grand Convention Center',
          category: 'conference',
          dateTime: futureIso(15),
          ticketPrice: 250,
          seatsAvailable: 300,
        },
        {
          eventCode: 'THEA-01',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(25),
          ticketPrice: 110,
          seatsAvailable: 60,
        },
      ];

      for (const evt of seedEvents) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events ordered chronologically', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-01',
        'TECH-01',
        'THEA-01',
      ]);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CON-01');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=royal')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('THEA-01');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('TECH-01');

      const byPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=70&maxPrice=120')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-01',
        'THEA-01',
      ]);

      const startDate = futureIso(10);
      const endDate = futureIso(20);
      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('TECH-01');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates an event while enforcing unique eventCode across other events', async () => {
      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Arena A',
          category: 'sports',
          dateTime: futureIso(8),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      const second = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Arena B',
          category: 'sports',
          dateTime: futureIso(9),
          ticketPrice: 60,
          seatsAvailable: 100,
        });

      // Keeping own eventCode is allowed
      const updateSelf = await request(ctx.app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One Updated',
          ticketPrice: 55,
        });
      expect(updateSelf.status).toBe(200);
      expect(updateSelf.body.event.name).toBe('Event One Updated');
      expect(updateSelf.body.event.ticketPrice).toBe(55);

      // Colliding with another event's code is rejected
      const collide = await request(ctx.app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-1' });
      expect(collide.status).toBe(409);
      expect(collide.body.error).toMatch(/event code/i);
    });

    it('deletes an existing event and returns 404 for missing events', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'To Be Deleted',
          venue: 'Studio X',
          category: 'theatre',
          dateTime: futureIso(6),
          ticketPrice: 30,
          seatsAvailable: 25,
        });

      const eventId = created.body.event.id;
      const delRes = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const listRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);

      const delMissing = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delMissing.status).toBe(404);
    });
  });
});
