import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { EventRepository } from '../repositories/eventRepository.js';
import { UserRepository } from '../repositories/userRepository.js';

function daysFromNowIso(days: number, hourUtc = 18): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

export async function seedDatabase(db: DatabaseSync): Promise<{ usersSeeded: number; eventsSeeded: number }> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  let usersSeeded = 0;
  let eventsSeeded = 0;

  const demoUsers = [
    {
      name: 'EventFlow Admin',
      email: 'admin@eventflow.com',
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
      role: 'admin' as const,
    },
    {
      name: 'Alex Rivera',
      email: 'alex@eventflow.com',
      password: process.env.SEED_USER_PASSWORD || 'User@123',
      role: 'user' as const,
    },
  ];

  for (const user of demoUsers) {
    if (!userRepo.findByEmail(user.email)) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      userRepo.create({
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
      });
      usersSeeded += 1;
    }
  }

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Aurora Symphony Live',
      venue: 'Grand Philharmonie Hall',
      category: 'concert',
      dateTime: daysFromNowIso(7, 19),
      ticketPrice: 89.0,
      seatsAvailable: 140,
      description: 'An atmospheric evening of contemporary orchestral works and live electronic acoustics.',
    },
    {
      eventCode: 'TECH-2027-02',
      name: 'Global Systems Architecture Summit',
      venue: 'Metro Convention Pavilion',
      category: 'conference',
      dateTime: daysFromNowIso(12, 9),
      ticketPrice: 249.0,
      seatsAvailable: 85,
      description: 'Two-track deep dive into distributed systems, resilience engineering, and AI tooling.',
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Championship Finals: United vs City',
      venue: 'Apex National Stadium',
      category: 'sports',
      dateTime: daysFromNowIso(18, 17),
      ticketPrice: 120.0,
      seatsAvailable: 42,
      description: 'Season-deciding derby under the floodlights with full stadium hospitality.',
    },
    {
      eventCode: 'THEA-2027-04',
      name: 'The Glass Clockmaker',
      venue: 'Lyric Heritage Playhouse',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 19),
      ticketPrice: 65.0,
      seatsAvailable: 28,
      description: 'Critically acclaimed modern drama staged in an intimate historic theatre.',
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Midnight Jazz & Soul Sessions',
      venue: 'Blue Note Velvet Lounge',
      category: 'concert',
      dateTime: daysFromNowIso(30, 21),
      ticketPrice: 54.5,
      seatsAvailable: 0,
      description: 'Intimate late-night quartet performance featuring guest brass soloists.',
    },
    {
      eventCode: 'TECH-2027-06',
      name: 'Craft & TDD Engineering Day',
      venue: 'Foundry Innovation Hub',
      category: 'conference',
      dateTime: daysFromNowIso(36, 10),
      ticketPrice: 149.0,
      seatsAvailable: 60,
      description: 'Hands-on katas, pairing sessions, and pragmatic clean architecture workshops.',
    },
  ];

  for (const event of sampleEvents) {
    if (!eventRepo.findByEventCode(event.eventCode)) {
      eventRepo.create(event);
      eventsSeeded += 1;
    }
  }

  return { usersSeeded, eventsSeeded };
}
