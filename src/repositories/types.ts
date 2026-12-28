export interface Venue {
    id: string;
    name: string;
    city: string;
    rows: number;
    seatsPerRow: number;
}

export type EventCategory = "movie" | "concert" | "sport" | "train";

export interface Event {
    id: string;
    title: string;
    category: EventCategory;
    description: string;
    createdAt: string;
}

export interface Show {
    id: string;
    eventId: string;
    venueId: string;
    startsAt: string;
    priceCents: number;
    version: number;
}

export type SeatStatus = "available" | "held" | "booked";

export interface Seat {
    id: string;
    showId: string;
    status: SeatStatus;
}

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface Booking {
    id: string;
    showId: string;
    seatIds: string[];
    status: BookingStatus;
    totalCents: number;
    createdAt: string;
    updatedAt: string;
}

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
