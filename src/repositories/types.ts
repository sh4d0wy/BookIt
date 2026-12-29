import type z from "zod";
import type { bookingSchema, bookingStatusSchema } from "../utils/zod/bookingValidators.ts";
import type { eventCategorySchema, eventSchema } from "../utils/zod/eventValidators.ts";
import type { seatSchema, seatStatusSchema } from "../utils/zod/seatValidators.ts";
import type { showSchema } from "../utils/zod/showValidators.ts";
import type { venueSchema } from "../utils/zod/venueValidators.ts";

export type Venue = z.infer<typeof venueSchema>;
export type EventCategory = z.infer<typeof eventCategorySchema>;
export type Event = z.infer<typeof eventSchema>;
export type Show = z.infer<typeof showSchema>;
export type SeatStatus = z.infer<typeof seatStatusSchema>;
export type Seat = z.infer<typeof seatSchema>;
export type BookingStatus = z.infer<typeof bookingStatusSchema>;
export type Booking = z.infer<typeof bookingSchema>;

export interface Repository<T extends { id: string }> {
    getById(id: string): Promise<T | undefined>;
    list(filter?: Partial<T>): Promise<T[]>;
    create(data: Omit<T, "id">): Promise<T>;
    update(id: string, patch: Partial<Omit<T, "id">>): Promise<T | undefined>;
}

export interface ShowRepository extends Repository<Show> {
    /** Adds 1 atomically. Call it on every seat change instead of update(). */
    incrementVersion(id: string): Promise<Show | undefined>;
}

export interface SeatRepository {
    getById(showId: string, id: string): Promise<Seat | undefined>;
    list(filter: { showId: string; status?: SeatStatus }): Promise<Seat[]>;
    /** Rejects if the show already has this seat. */
    create(seat: Seat): Promise<Seat>;
    /**
     * Moves every seat from one status to another, or none of them.
     * Returns false if any seat is missing or not in `from`. Must be atomic:
     * this is what stops two people getting the same seat.
     */
    changeStatus(showId: string, ids: string[], from: SeatStatus, to: SeatStatus): Promise<boolean>;
}

export interface Repositories {
    venues: Repository<Venue>;
    events: Repository<Event>;
    shows: ShowRepository;
    seats: SeatRepository;
    bookings: Repository<Booking>;
}
