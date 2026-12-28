import type { Seat, SeatRepository } from "../types.ts";

export function memorySeatRepository(initial: Seat[] = []): SeatRepository {
    const shows = new Map<string, Map<string, Seat>>();
    for (const seat of initial) {
        const seats = shows.get(seat.showId) ?? new Map<string, Seat>();
        shows.set(seat.showId, seats.set(seat.id, seat));
    }
    return {
        async getById(showId, id) {
            return structuredClone(shows.get(showId)?.get(id));
        },
        async list({ showId, status }) {
            const seats = [...(shows.get(showId)?.values() ?? [])];
            return structuredClone(status ? seats.filter((seat) => seat.status === status) : seats);
        },
        async create(seat) {
            const seats = shows.get(seat.showId) ?? new Map<string, Seat>();
            if (seats.has(seat.id)) throw new Error(`Seat ${seat.id} already exists in show ${seat.showId}`);
            seats.set(seat.id, structuredClone(seat));
            shows.set(seat.showId, seats);
            return structuredClone(seat);
        },
        // No await between the check and the write, or two callers could both pass the check.
        async changeStatus(showId, ids, from, to) {
            const seats = ids.map((id) => shows.get(showId)?.get(id));
            if (!seats.every((seat) => seat?.status === from)) return false;
            for (const seat of seats) seat!.status = to;
            return true;
        },
    };
}
