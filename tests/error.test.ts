import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import express from "express";
import { errorHandler, HttpError } from "../src/utils/error.ts";

describe("errorHandler", () => {
    let server: Server;
    let url: string;

    before(async () => {
        const app = express();
        app.get("/taken", async () => { throw new HttpError("Seat A1 is already taken", 409, "SEAT_UNAVAILABLE"); });
        app.get("/crash", async () => { throw new Error("secret detail"); });
        app.use(errorHandler);
        server = app.listen(0);
        await once(server, "listening");
        url = `http://localhost:${(server.address() as AddressInfo).port}`;
    });

    after(() => { server.close(); });

    it("sends the status, code and message of an HttpError", async () => {
        const res = await fetch(`${url}/taken`);
        assert.equal(res.status, 409);
        assert.deepEqual(await res.json(), {
            success: false, code: "SEAT_UNAVAILABLE", message: "Seat A1 is already taken",
        });
    });

    it("logs an unexpected error but hides its details from the client", async (t) => {
        const log = t.mock.method(console, "error", () => {});
        const res = await fetch(`${url}/crash`);
        assert.equal(res.status, 500);
        assert.deepEqual(await res.json(), {
            success: false, code: "INTERNAL_ERROR", message: "Something went wrong",
        });
        assert.equal(log.mock.calls[0]?.arguments[0].message, "secret detail");
    });
});
