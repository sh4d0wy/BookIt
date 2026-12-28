import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer, type AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { config } from "dotenv";
config();

let server: ChildProcess;
let url: string;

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
        server = spawn(process.execPath, ["src/index.ts"], {
            env: { ...process.env, PORT: String(port) },
            stdio: ["ignore", "pipe", "inherit"],
        });
        // wait for the "Server started" log, fail if the process dies first
        await Promise.race([
            once(server.stdout!, "data"),
            once(server, "exit").then(() => { throw new Error("server exited before listening"); }),
        ]);
    }, { timeout: 10_000 });

    after(() => { server.kill(); });

    it("GET / returns success", async () => {
        const res = await fetch(url);
        assert.equal(res.status, 200);
        assert.deepEqual(await res.json(), { success: true });
    });

    it("unknown route returns 404", async () => {
        const res = await fetch(`${url}/nope`);
        assert.equal(res.status, 404);
    });

    it("malformed JSON body returns 400", async () => {
        const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{bad",
        });
        assert.equal(res.status, 400);
    });
});
