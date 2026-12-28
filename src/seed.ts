import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { SNAPSHOT_FILE, writeSnapshot } from "./repositories/memory/snapshot.ts";
import type { EventCategory, Repositories, Show, Venue } from "./repositories/types.ts";

const VENUES: Omit<Venue, "id">[] = [
    { name: "Regal Cinema", city: "Delhi", rows: 8, seatsPerRow: 10 },
    { name: "City Arena", city: "Mumbai", rows: 12, seatsPerRow: 15 },
    { name: "Lakeside Hall", city: "Bengaluru", rows: 5, seatsPerRow: 8 },
];
const CATEGORIES: EventCategory[] = ["movie", "concert", "sport", "train"];
const SHOWS_PER_EVENT = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

async function createSeats({ seats }: Repositories, show: Show, venue: Venue) {
    // shortcut: single row letters, so 26 rows at most; extend when a venue is bigger
    for (let row = 0; row < venue.rows; row++) {
        for (let number = 1; number <= venue.seatsPerRow; number++) {
            const id = `${String.fromCharCode(65 + row)}${number}`;
            await seats.create({ id, showId: show.id, status: "available" });
        }
    }
}

export async function seed(repositories: Repositories, eventCount: number) {
    const { venues, events, shows } = repositories;
    const now = Date.now();
    const seededVenues = await Promise.all(VENUES.map((venue) => venues.create(venue)));

    for (let i = 0; i < eventCount; i++) {
        const category = CATEGORIES[i % CATEGORIES.length]!;
        const event = await events.create({
            title: `Sample ${category} ${i + 1}`,
            category,
            description: `Seed data for a ${category} event.`,
            createdAt: new Date(now).toISOString(),
        });
        for (let j = 0; j < SHOWS_PER_EVENT; j++) {
            const venue = seededVenues[(i + j) % seededVenues.length]!;
            const show = await shows.create({
                eventId: event.id,
                venueId: venue.id,
                startsAt: new Date(now + (i + j + 1) * DAY_MS).toISOString(),
                priceCents: 25_000 + (i % 4) * 5_000,
                version: 0,
            });
            await createSeats(repositories, show, venue);
        }
    }
}

// Runs only through `pnpm seed`, not when a test imports this file.
if (import.meta.main) {
    config();
    const eventCount = Number(process.env.SEED_EVENTS || 20);
    if (!Number.isInteger(eventCount) || eventCount < 0) {
        throw new Error("SEED_EVENTS must be a whole number, 0 or more");
    }
    const repositories = createMemoryRepositories();
    await seed(repositories, eventCount);
    await writeSnapshot(repositories);
    console.log(`Wrote ${eventCount} events to ${SNAPSHOT_FILE}. Restart the server to load them.`);
}
