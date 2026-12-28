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
});
