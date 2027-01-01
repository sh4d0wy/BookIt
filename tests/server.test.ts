import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { config } from "dotenv";
config();

let server: ChildProcess;
let url: string;
// run in a temp folder, so the tests never touch the real data/seed.json
const cwd = mkdtempSync(join(tmpdir(), "bookit-"));

async function freePort() {
    const probe = createServer().listen(0);
    await once(probe, "listening");
    const { port } = probe.address() as AddressInfo;
    probe.close();
    return port;
}

describe("server", () => {
    before(async () => {
        const port = await freePort();
        url = `http://localhost:${port}`;
        execFileSync(process.execPath, [resolve("src/seed.ts")], {
            cwd,
            env: { ...process.env, SEED_EVENTS: "1" },
        });
        server = spawn(process.execPath, [resolve("src/index.ts")], {
            cwd,
            env: { ...process.env, PORT: String(port) },
            stdio: ["ignore", "pipe", "inherit"],
        });
        // wait for the "Server started" log, fail if the process dies first
        await Promise.race([
            (async () => {
                let output = "";
                while (!output.includes("Server started")) output += (await once(server.stdout!, "data"))[0];
            })(),
            once(server, "exit").then(() => { throw new Error("server exited before listening"); }),
        ]);
    }, { timeout: 10_000 });

    after(() => {
        server.kill();
        rmSync(cwd, { recursive: true });
    });

    it("GET /health returns success", async () => {
        const res = await fetch(`${url}/health`);
        assert.equal(res.status, 200);
        assert.equal((await res.json() as { success: boolean }).success, true);
    });

    it("unknown route returns 404", async () => {
        const res = await fetch(`${url}/nope`);
        assert.equal(res.status, 404);
        assert.deepEqual(await res.json(), { success: false, code: "NOT_FOUND", message: "Route not found" });
    });

    it("malformed JSON body returns 400", async () => {
        const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{bad",
        });
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { success: false, code: "INVALID_REQUEST", message: "Invalid request" });
    });

    const postEvent = (body: unknown) => fetch(`${url}/api/v1/events`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });

    it("POST /api/v1/events creates an event with server set fields", async () => {
        const input = { title: "Gig", category: "concert", description: "Live" };
        const res = await postEvent({ ...input, id: "mine" });
        assert.equal(res.status, 201);
        const { event } = await res.json() as { event: Record<string, string> };
        assert.notEqual(event.id, "mine");
        assert.ok(event.createdAt);
        assert.equal(event.title, input.title);
    });

    it("POST /api/v1/events returns 400 naming each bad field", async () => {
        const res = await postEvent({ title: " ", category: "dance" });
        assert.equal(res.status, 400);
        const body = await res.json() as { code: string; errors: { field: string }[] };
        assert.equal(body.code, "VALIDATION_ERROR");
        assert.deepEqual(body.errors.map((e) => e.field), ["title", "category", "description"]);
    });

    it("POST /api/v1/events without a body returns 400", async () => {
        const res = await fetch(`${url}/api/v1/events`, { method: "POST" });
        assert.equal(res.status, 400);
    });

    const getShows = (eventId: string) => fetch(`${url}/api/v1/events/${eventId}/shows`);
    type ShowsBody = { success: boolean; totalShows: number; shows: { eventId: string }[] };

    it("GET /api/v1/events/:id/shows returns the shows of that event", async () => {
        const { events } = await (await fetch(`${url}/api/v1/events`)).json() as { events: { id: string; title: string }[] };
        const seeded = events.find((event) => event.title.startsWith("Sample"))!;
        const res = await getShows(seeded.id);
        assert.equal(res.status, 200);
        const body = await res.json() as ShowsBody;
        assert.equal(body.success, true);
        assert.equal(body.totalShows, 2);
        assert.deepEqual(body.shows.map((show) => show.eventId), [seeded.id, seeded.id]);
    });

    it("GET /api/v1/events/:id/shows leaves out other events' shows", async () => {
        const created = await postEvent({ title: "No shows", category: "movie", description: "New" });
        const { event } = await created.json() as { event: { id: string } };
        const res = await getShows(event.id);
        assert.equal(res.status, 200);
        assert.deepEqual(await res.json(), { success: true, totalShows: 0, shows: [] });
    });

    it("GET /api/v1/events/:id/shows rejects an id that is not a UUID", async () => {
        const res = await getShows("abc");
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { success: false, code: "INVALID_ID", message: "Invalid ID" });
    });

    const listEvents = async (query: string) => {
        const res = await fetch(`${url}/api/v1/events${query}`);
        assert.equal(res.status, 200);
        return (await res.json() as { totalEvents: number; events: { title: string; category: string }[] });
    };

    it("GET /api/v1/events filters by category and sorts by title", async () => {
        await postEvent({ title: "Zulu", category: "sport", description: "d" });
        await postEvent({ title: "Alpha", category: "sport", description: "d" });

        const sorted = await listEvents("?category=sport&sort=title");
        assert.deepEqual(sorted.events.map((event) => event.title), ["Alpha", "Zulu"]);
        assert.equal(sorted.totalEvents, 2);

        const titles = (await listEvents("?sort=title")).events.map((event) => event.title);
        assert.deepEqual(titles, titles.toSorted((a, b) => a.localeCompare(b)));
        assert.equal(titles.length, (await listEvents("")).totalEvents);
    });

    it("GET /api/v1/events rejects an unknown category or sort", async () => {
        for (const query of ["?category=dance", "?sort=price"]) {
            const res = await fetch(`${url}/api/v1/events${query}`);
            assert.equal(res.status, 400);
            assert.equal((await res.json() as { code: string }).code, "VALIDATION_ERROR");
        }
    });

    it("GET /api/v1/events links to shows instead of embedding them", async () => {
        const { events } = await (await fetch(`${url}/api/v1/events`)).json() as { events: object[] };
        assert.ok(events.length > 0);
        assert.ok(events.every((event) => "links" in event && !("shows" in event)));
    });

    it("GET /api/v1/events/:id/shows returns 404 for an unknown event", async () => {
        const res = await getShows("00000000-0000-4000-8000-000000000000");
        assert.equal(res.status, 404);
        assert.deepEqual(await res.json(), { success: false, code: "NOT_FOUND", message: "Event Not Found" });
    });

    it("every event response links to its shows", async () => {
        type Linked = { id: string; links: { shows: string } };
        const check = (event: Linked) => assert.deepEqual(event.links, { shows: `/api/v1/events/${event.id}/shows` });

        const created = await (await postEvent({ title: "Linked", category: "train", description: "d" })).json() as { event: Linked };
        check(created.event);
        const one = await (await fetch(`${url}/api/v1/events/${created.event.id}`)).json() as { event: Linked };
        check(one.event);
        const { events } = await (await fetch(`${url}/api/v1/events`)).json() as { events: Linked[] };
        events.forEach(check);
        assert.equal((await fetch(`${url}${created.event.links.shows}`)).status, 200);
    });

    it("GET /api/v1/events/:id rejects a badly formed id with the same error as /shows", async () => {
        const res = await fetch(`${url}/api/v1/events/abc`);
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { success: false, code: "INVALID_ID", message: "Invalid ID" });
    });

    it("POST /api/v1/events limits the length of title and description", async () => {
        const event = { title: "t".repeat(200), category: "movie", description: "d".repeat(2000) };
        assert.equal((await postEvent(event)).status, 201);

        const res = await postEvent({ ...event, title: event.title + "t", description: event.description + "d" });
        assert.equal(res.status, 400);
        const body = await res.json() as { message: string; errors: { field: string }[] };
        assert.equal(body.message, "Invalid request");
        assert.deepEqual(body.errors.map((e) => e.field), ["title", "description"]);
    });
});
