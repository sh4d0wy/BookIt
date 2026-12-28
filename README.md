# BookIt

A seat booking platform. People browse events, pick seats for a show, hold them, pay, and get a confirmed booking. Two people must never get the same seat. Organizers see their sales. By the end, the platform must survive a sale-day spike.

**Status:** early setup. The server answers `GET /` with `{ "success": true }`. The in-memory repositories and seed data exist. The booking features are not built yet.

## Who uses it

- **Customers** browse events, see a live seat map and book seats.
- **Organizers** create events and shows, and watch sales.
- **Partners** (payment provider, theatres, resellers) call the API or get called by it.
- **Operators** deploy it, watch it and fix it.

## Stack

- Node.js 24 and TypeScript (ES modules)
- Express 5
- Tests with the built-in `node:test`
- In-memory storage. No database, Redis or queue at the start.

Add a package only when a task needs one.

## Getting started

You need Node.js 24 and pnpm.

```sh
pnpm install
pnpm dev
```

The server listens on port 3000. To change it, set `PORT` in the environment or in a `.env` file.

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `pnpm dev`       | Run from source and restart on changes    |
| `pnpm dev:seed`  | Same as `dev`, with 20 sample events      |
| `pnpm build`     | Compile `src/` to `dist/`                 |
| `pnpm start`     | Run the compiled server (build first)     |
| `pnpm typecheck` | Type-check `src/` without writing files   |
| `pnpm test`      | Run the tests in `tests/`                 |

Storage is in memory, so data is lost on every restart and seeding happens inside the server as it starts. Set `SEED_EVENTS` to choose how many events to create, for example `SEED_EVENTS=120 pnpm dev`. Without it, the server starts empty.

Relative imports must include the `.ts` extension, because Node runs the source files directly. `enum` and constructor parameter properties are not supported that way.

## Project layout

```
src/
  index.ts        server entry point
  seed.ts         sample data, used when SEED_EVENTS is set
  routes/         HTTP routes
  services/       business logic
  repositories/   data access
    types.ts      entities and repository interfaces
    memory/       in-memory versions
tests/
```

## Domain model

Use these names. You may add fields, but do not rename these.

| Entity    | Fields |
| --------- | ------ |
| `Venue`   | `id`, `name`, `city`, `rows` (number), `seatsPerRow` (number) |
| `Event`   | `id`, `title`, `category` (`movie`, `concert`, `sport`, `train`), `description`, `createdAt` |
| `Show`    | `id`, `eventId`, `venueId`, `startsAt`, `priceCents`, `version` (number, starts at 0, grows by 1 on every seat change) |
| `Seat`    | `id` (row letter then number, like `A1`), `showId`, `status` (`available`, `held`, `booked`) |
| `Booking` | `id`, `showId`, `seatIds` (array), `status` (`pending`, `confirmed`, `cancelled`), `totalCents`, `createdAt`, `updatedAt` |

### Rules

- A seat is identified by `showId` and `id` together. `A1` exists in every show, so never look a seat up by `id` alone.
- A show has one seat for each row and number of its venue.
- A booking starts as `pending` and holds its seats. `confirmed` means paid. `cancelled` releases the seats.
- Money is always an integer in cents. The currency is INR.
- IDs are strings. Times are ISO 8601 in UTC, like `2026-12-26T18:30:00.000Z`.

## The repository rule

All data access goes through repository objects, so the storage can be swapped later without rewriting the app.

- There is one repository for each entity: `venues`, `events`, `shows`, `seats` and `bookings`. Each one is added by the task that first needs it.
- Each repository is an object with `async` methods, such as `getById(id)`, `list(filter)`, `create(data)` and `update(id, patch)`. For seats the key has two parts: `getById(showId, id)`.
- Every method is `async`, even in memory, because the real store will be asynchronous.
- Routes and services never read a `Map` or an array of stored data directly. They call a repository.
- The in-memory versions live in `src/repositories/memory/`.
- Services get repositories passed in. They do not import them.
