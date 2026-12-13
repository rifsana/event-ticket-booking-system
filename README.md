# EventFlow — Event Ticket Booking System (TDD Kata)

**Author:** Rifsana — designed, implemented, tested, and documented this project, with an AI pair-programmer (Antigravity) used throughout under the assessment's AI Usage Policy. See [My Contributions](#my-contributions) and [My AI Usage](#my-ai-usage).

A full-stack Event Ticket Booking System built using **Test-Driven Development (Red-Green-Refactor)** with **Node.js + TypeScript + Express + SQLite** on the backend and **React + TypeScript + Tailwind CSS** on the frontend.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Business Rules & API Reference](#business-rules--api-reference)
- [Local Setup & Running](#local-setup--running)
- [Screenshots](#screenshots)
- [Test Report](#test-report)
- [My Contributions](#my-contributions)
- [My AI Usage](#my-ai-usage)

---

## Project Overview

EventFlow enables users to register, authenticate via JWT, discover upcoming live events using multi-criteria search/filtering, book tickets atomically, and manage or cancel upcoming reservations. Admin users have dedicated controls to create, edit, and delete events as well as expand seat capacity.

Key engineering highlights:
- **Strict Red-Green-Refactor TDD history** across auth, events, bookings, seeding, and frontend workflows.
- **Persistent SQLite storage** (`node:sqlite` `DatabaseSync` with WAL mode and foreign keys enabled) — no in-memory database workarounds.
- **Atomic SQLite transactions (`BEGIN IMMEDIATE`)** ensuring concurrent bookings never oversell seats and cancellations restore seats consistently.
- **Clean layered architecture** separating routes, services, repositories, domain errors, and validation primitives.

---

## Architecture & Tech Stack

### Backend (`/backend`)
- **Runtime & Language:** Node.js 22+, TypeScript 5.7
- **Framework:** Express 4
- **Database:** File-backed SQLite via Node's built-in `node:sqlite` (`DatabaseSync`)
- **Authentication & Security:** `bcryptjs` password hashing + `jsonwebtoken` (JWT Bearer auth)
- **Testing:** Vitest + Supertest + `@vitest/coverage-v8`

### Frontend (`/frontend`)
- **Framework & Build:** React 18, TypeScript, Vite 6
- **Styling:** Tailwind CSS 3, Lucide Icons
- **Testing:** Vitest + React Testing Library + `jsdom`

---

## Business Rules & API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Registers a new standard user (`role: 'user'`), prevents duplicate emails (case-insensitive), hashes passwords, and returns a JWT.
- `POST /api/auth/login` — Authenticates credentials and returns a JWT + public user profile.
- `GET /api/auth/me` — Returns the authenticated user's profile.

### Events (`/api/events` — Protected)
- `GET /api/events` — Lists all upcoming events (`dateTime > now`) ordered chronologically. (Admins can pass `?includePast=true`).
- `GET /api/events/search` — Searches upcoming events by `name`, `venue`, `category`, `startDate` / `endDate`, and `minPrice` / `maxPrice`.
- `POST /api/events` *(Admin only)* — Creates an event with unique `eventCode` (case-insensitive uniqueness enforced).
- `PUT /api/events/:id` *(Admin only)* — Updates event details while rejecting `eventCode` collisions with other events.
- `DELETE /api/events/:id` *(Admin only)* — Deletes an event.

### Bookings & Seats (`/api/events/:id/*` & `/api/bookings/*` — Protected)
- `POST /api/events/:id/book` — Books `{ tickets }` (whole number >= 1 and <= `seatsAvailable`) inside a SQLite transaction, rejects past events, stores `totalPrice` at time of booking, and decrements `seatsAvailable`.
- `POST /api/events/:id/add-seats` *(Admin only)* — Adds `{ seats }` (whole number >= 1) to `seatsAvailable`.
- `GET /api/bookings/me` — Lists the authenticated user's bookings with joined event details.
- `POST /api/bookings/:id/cancel` — Cancels a confirmed booking before the event starts (only by the user who made it), restores tickets to `seatsAvailable`, and rejects double cancellations.

---

## Local Setup & Running

### Prerequisites
- Node.js **v22.5+** (required for built-in `node:sqlite`)
- npm **10+**

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # Optional; defaults work out of the box
npm run dev
```
The API starts on `http://localhost:4000`. On an empty database, the server automatically seeds demo accounts and 6 sample events (or run `npm run seed` manually).

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The SPA starts on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000`.

### Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventflow.com` | `Admin@123` |
| **Member** | `alex@eventflow.com` | `User@123` |

---

## Screenshots

### 1. Sign In & Create Account
![Authentication View](docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Multi-Filter Search
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Ticket Booking Modal (Live Price Calculation)
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation Flow
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (Create, Edit, Delete, Add Seats)
![Admin Dashboard](docs/screenshots/05-admin-dashboard.png)

---

## Test Report

### Backend Suite (`cd backend && npm run test:coverage`)
- **Test Files:** 5 passed (`health.test.ts`, `auth.test.ts`, `events.test.ts`, `bookings.test.ts`, `seed.test.ts`)
- **Total Tests:** **32 passed (32)**
- **Coverage (`@vitest/coverage-v8`):**
  - Statements: **93.31%**
  - Branches: **81.85%**
  - Functions: **100%**
  - Lines: **93.31%**

### Frontend Suite (`cd frontend && npm test`)
- **Test Files:** 1 passed (`tests/App.test.tsx`)
- **Total Tests:** **5 passed (5)**
- Verified workflows: Sign In / Register form toggling & login, disabled buttons for sold-out and past events, ticket booking modal & live total calculation, event search filtering, My Bookings cancellation, and role-gated Admin controls.

---

## My Contributions

Everything below was specified, decided, reviewed, and verified by me; the AI pair-programmer drafted code and tests under my direction (see [My AI Usage](#my-ai-usage)).

- **Requirements & domain modelling:** Translated the kata brief into concrete business rules — case-insensitive unique `eventCode`, whole-number ticket bounds against `seatsAvailable`, no booking of past events, price snapshotted at booking time, ownership + start-time guards on cancellation, and admin-only mutations with no self-escalation on registration.
- **Architecture decisions:** Chose a layered Express structure (routes → service → repository → domain errors), file-backed SQLite via `node:sqlite` instead of an in-memory store, and `BEGIN IMMEDIATE` transactions so concurrent bookings can never oversell seats.
- **Database design:** Defined the schema — `COLLATE NOCASE` unique `event_code`, foreign keys, `CHECK` constraints, WAL mode — and the invariant that cancellations restore seats inside the same transaction.
- **Test-Driven Development:** Drove the Red-Green-Refactor loop across every module. I wrote and reviewed each Red-phase suite first (auth, events, bookings, seed, SPA), confirmed it failed for the right reason, then accepted only the minimal Green implementation before refactoring shared validators and repository methods.
- **Frontend design:** Owned the information architecture and visual design of the EventFlow SPA — the dark box-office theme, responsive event grid, category badges, search/filter bar, booking modal with live price calculation, My Bookings flow, and the role-gated Admin Studio.
- **Verification & QA:** Ran both suites to green with coverage (backend 93.31% statements, 32/32 tests; frontend 5/5), exercised the running full-stack app end-to-end with Chrome DevTools Protocol automation, and captured the screenshots below.
- **Debugging:** Diagnosed and fixed environment-specific issues — `node:sqlite` ESM loading, Vitest `typeRoots` scoping, and Vite `/api` proxy configuration.
- **Git workflow:** Authored all 16 commits, keeping the required Red → Green → Refactor narrative in history and the mandated AI co-author trailer on every AI-assisted commit.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind Agentic IDE / Gemini):** Used as an interactive pair-programmer throughout the full TDD lifecycle.

### How AI Was Used
1. **Architecture & Schema Planning:** I used AI to brainstorm and pressure-test the layered Express + Repository + Service structure, SQLite schema constraints (`COLLATE NOCASE` unique `event_code`, foreign keys, `CHECK` constraints), and `BEGIN IMMEDIATE` transaction boundaries — then decided on the final design myself.
2. **TDD Red-Green-Refactor Execution:** I directed AI to draft Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`, `seed.test.ts`) and React Testing Library workflow tests (`App.test.tsx`) **before** any production module existed. I reviewed every assertion against the brief, verified the failing Red states, and kept the Green implementations minimal before refactoring shared validators and repository methods.
3. **Frontend Styling & Accessibility:** I specified the Tailwind CSS dark box-office UI, responsive grid layout, category badges, and modal dialogs, iterating with AI on the markup until it matched the design I wanted.
4. **Live Verification & Debugging:** I used AI-assisted Chrome DevTools Protocol automation to exercise the running full-stack app end-to-end and capture screenshots, and worked with AI to resolve environment-specific TypeScript/Vitest configuration issues (such as `node:sqlite` ESM loading and `typeRoots` scoping).

### Reflection on Impact
Using AI inside a strict **Red-Green-Refactor** workflow significantly accelerated boilerplate creation and edge-case discovery (such as ensuring price-at-booking snapshots survive later price updates, blocking admin self-escalation on registration, and preventing cross-user or post-start cancellations). Reviewing each test expectation first kept AI-generated implementation code tightly scoped to verified business rules rather than speculative features. The main risk I had to manage was over-trusting plausible-looking output: every AI suggestion was checked against the kata's business rules, run against the test suite, and read line by line before it was committed.

---

## AI Chat History

Raw, unedited session transcripts are stored in [`prompts/session-transcript.jsonl`](prompts/session-transcript.jsonl).
