import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Booking, Event, Repositories, Seat, Show, Venue } from "../types.ts";

export interface Snapshot {
    venues: Venue[];
    events: Event[];
    shows: Show[];
    seats: Seat[];
    bookings: Booking[];
}

// Memory is not shared between processes, so the seed command hands its data to the server in this file.
const SNAPSHOT_DIR = "src/repositories/data";
export const SNAPSHOT_FILE = `${SNAPSHOT_DIR}/seed.json`;

export function readSnapshot(): Snapshot | undefined {
    if (!existsSync(SNAPSHOT_FILE)) return undefined;
    return JSON.parse(readFileSync(SNAPSHOT_FILE, "utf8"));
}

export async function writeSnapshot({ venues, events, shows, seats, bookings }: Repositories) {
    const allShows = await shows.list();
    const snapshot: Snapshot = {
        venues: await venues.list(),
        events: await events.list(),
        shows: allShows,
        seats: (await Promise.all(allShows.map((show) => seats.list({ showId: show.id })))).flat(),
        bookings: await bookings.list(),
    };
    mkdirSync(SNAPSHOT_DIR, { recursive: true });
    writeFileSync(SNAPSHOT_FILE, JSON.stringify(snapshot));
}
