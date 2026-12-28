import type { Repositories } from "../types.ts";
import { memoryRepository } from "./base.ts";
import { memorySeatRepository } from "./seats.ts";
import { memoryShowRepository } from "./shows.ts";

export function createMemoryRepositories(): Repositories {
    return {
        venues: memoryRepository(),
        events: memoryRepository(),
        shows: memoryShowRepository(),
        seats: memorySeatRepository(),
        bookings: memoryRepository(),
    };
}
