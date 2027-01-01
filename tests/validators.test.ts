import assert from "node:assert/strict";
import { it } from "node:test";
import { createMemoryRepositories } from "../src/repositories/memory/index.ts";
import { seed } from "../src/seed.ts";
import { createBookingSchema } from "../src/utils/zod/bookingValidators.ts";
import { createEventSchema, eventSchema } from "../src/utils/zod/eventValidators.ts";
import { seatSchema } from "../src/utils/zod/seatValidators.ts";
import { showSchema } from "../src/utils/zod/showValidators.ts";
import { venueSchema } from "../src/utils/zod/venueValidators.ts";

it("seed data passes the schemas", async () => {
    const repositories = createMemoryRepositories();
    await seed(repositories, 4);
    for (const venue of await repositories.venues.list()) venueSchema.parse(venue);
    for (const event of await repositories.events.list()) eventSchema.parse(event);
    for (const show of await repositories.shows.list()) {
        showSchema.parse(show);
        for (const seat of await repositories.seats.list({ showId: show.id })) seatSchema.parse(seat);
    }
});

it("create schemas reject bad input and drop server fields", () => {
    const event = { title: "Show", category: "movie", description: "A show" };
    assert.deepEqual(createEventSchema.parse({ ...event, id: "mine" }), event);
    assert.equal(createEventSchema.safeParse({ ...event, category: "dance" }).success, false);
    assert.equal(createEventSchema.safeParse({ ...event, title: "  " }).success, false);

    const showId = "6278b590-20f7-4350-b9dd-2f605923d274";
    assert.equal(createBookingSchema.safeParse({ showId, seatIds: ["A1", "B12"] }).success, true);
    for (const seatIds of [[], ["1A"], ["A1", "A1"]]) {
        assert.equal(createBookingSchema.safeParse({ showId, seatIds }).success, false);
    }
});
