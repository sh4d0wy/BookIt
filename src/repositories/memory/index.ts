import type { Repositories } from "../types.ts";
import { memoryRepository } from "./base.ts";
import { memorySeatRepository } from "./seats.ts";
import { memoryShowRepository } from "./shows.ts";
import type { Snapshot } from "./snapshot.ts";

export function createMemoryRepositories(initial?: Snapshot): Repositories {
    return {
        venues: memoryRepository(initial?.venues),
        events: memoryRepository(initial?.events),
        shows: memoryShowRepository(initial?.shows),
        seats: memorySeatRepository(initial?.seats),
        bookings: memoryRepository(initial?.bookings),
    };
}
