import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { it, type TestContext } from "node:test";
import { stripVTControlCharacters } from "node:util";
import type { Request, Response } from "express";
import { requestLogger } from "../src/utils/logger.ts";

function logRequest(t: TestContext, statusCode: number, writableFinished: boolean) {
    const log = t.mock.method(console, "log", () => {});
    const error = t.mock.method(console, "error", () => {});
    const res = Object.assign(new EventEmitter(), { statusCode, writableFinished, get: () => "15" });
    requestLogger({ method: "GET", path: "/health" } as Request, res as unknown as Response, () => {});
    res.emit("close");
    // chalk adds colour codes when the tests run in a terminal
    return {
        logs: log.mock.calls.map((call) => stripVTControlCharacters(call.arguments[0])),
        errors: error.mock.calls.map((call) => JSON.parse(stripVTControlCharacters(call.arguments[0]))),
    };
}

it("logs a successful request as one morgan style line", (t) => {
    const { logs, errors } = logRequest(t, 200, true);
    assert.equal(logs.length, 1);
    assert.match(logs[0], /^GET \/health 200 [\d.]+ ms - 15$/);
    assert.equal(errors.length, 0);
});

for (const [name, status, completed] of [
    ["a failed request", 404, true],
    ["a client that disconnected early", 200, false],
] as const) {
    it(`logs ${name} as a line and as JSON`, (t) => {
        const { logs, errors } = logRequest(t, status, completed);
        assert.equal(logs.length, 1);
        assert.match(logs[0], new RegExp(`^GET /health ${status} [\\d.]+ ms - 15$`));
        assert.equal(errors.length, 1);
        assert.equal(errors[0].path, "/health");
        assert.equal(errors[0].status, status);
        assert.equal(errors[0].completed, completed);
    });
}
