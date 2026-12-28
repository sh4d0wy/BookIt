import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemoryRepositories } from "../src/repositories/memory/index.ts";
import { seed } from "../src/seed.ts";

const venue = { name: "Hall", city: "Delhi", rows: 2, seatsPerRow: 3 };

describe("memory repositories", () => {
    it("creates, reads, filters and updates", async () => {
        const { venues } = createMemoryRepositories();
        const created = await venues.create(venue);
        await venues.create({ ...venue, city: "Mumbai" });
        assert.deepEqual(await venues.getById(created.id), created);
        assert.deepEqual(await venues.list({ city: "Delhi" }), [created]);
        assert.equal((await venues.list()).length, 2);
        assert.deepEqual(await venues.update(created.id, { name: "New" }), { ...created, name: "New" });
        assert.equal(await venues.update("missing", { name: "New" }), undefined);
    });

    it("returns copies, so stored data only changes through a method", async () => {
        const { venues } = createMemoryRepositories();
        const created = await venues.create(venue);
        created.name = "Changed";
        (await venues.list())[0]!.name = "Changed";
        assert.equal((await venues.getById(created.id))?.name, "Hall");
    });

    it("increments a show version", async () => {
        const { shows } = createMemoryRepositories();
        const show = await shows.create({ eventId: "e", venueId: "v", startsAt: "", priceCents: 1, version: 0 });
        await Promise.all([shows.incrementVersion(show.id), shows.incrementVersion(show.id)]);
        assert.equal((await shows.getById(show.id))?.version, 2);
    });

    it("gives a contested seat to one caller and changes all seats or none", async () => {
        const { seats } = createMemoryRepositories();
        for (const id of ["A1", "A2", "A3"]) await seats.create({ id, showId: "s1", status: "available" });
        await seats.create({ id: "A2", showId: "s2", status: "available" });

        const results = await Promise.all([
            seats.changeStatus("s1", ["A1", "A2"], "available", "held"),
            seats.changeStatus("s1", ["A3", "A2"], "available", "held"),
        ]);
        assert.deepEqual(results, [true, false]);
        assert.equal((await seats.getById("s1", "A3"))?.status, "available");
        assert.equal((await seats.getById("s2", "A2"))?.status, "available");
        assert.equal(await seats.changeStatus("s1", ["A3", "Z9"], "available", "held"), false);
        await assert.rejects(seats.create({ id: "A1", showId: "s1", status: "available" }));
    });
});

it("seed gives every show one seat per row and number of its venue", async () => {
    const repositories = createMemoryRepositories();
    await seed(repositories, 5);
    assert.equal((await repositories.events.list()).length, 5);
    const shows = await repositories.shows.list();
    assert.equal(shows.length, 10);
    for (const show of shows) {
        const showVenue = (await repositories.venues.getById(show.venueId))!;
        const seats = await repositories.seats.list({ showId: show.id, status: "available" });
        assert.equal(seats.length, showVenue.rows * showVenue.seatsPerRow);
        assert.equal(seats[0]?.id, "A1");
    }
});
