import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeD1 } from "./d1shim";
import { mediaRoute, resolveThread, type MediaRow } from "../src/attachments";
import { DEMO_PHOTOS, DEMO_VIDEOS, DEMO_VOICES, useDemo } from "../src/demo";
import { demoTick } from "../src/demo_tick";
import worker from "../src/index";
import { graph, privateReply, sendText } from "../src/meta";
import { aiBlocker } from "../src/ready";
import type { Env } from "../src/setter";

const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;

// A demo Worker has no secrets at all: only DEMO "1".
function makeEnv(demo: boolean): Env {
  return {
    DB: makeD1(),
    AI: {} as Ai,
    ANTHROPIC_API_KEY: "",
    MANYCHAT_API_KEY: "",
    INBOUND_SECRET: "",
    ADMIN_PASSWORD: "",
    REVIEW_PASSWORD: "",
    SKOOL_LINK: "https://example.com/guide",
    AUTOPILOT: "false",
    REPLY_DELAY_MIN_S: "2",
    REPLY_DELAY_MAX_S: "5",
    TRANSPORT: "meta",
    META_IG_APP_ID: "demo",
    META_APP_SECRET: "",
    META_VERIFY_TOKEN: "",
    ...(demo ? { DEMO: "1" } : {}),
  };
}

let fetched: string[] = [];
beforeEach(() => {
  fetched = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL | Request) => {
      fetched.push(String(url instanceof Request ? url.url : url));
      return new Response(JSON.stringify({ message_id: "real_mid", recipient_id: "1" }), { headers: { "Content-Type": "application/json" } });
    }),
  );
});
afterEach(() => {
  useDemo(false);
  vi.unstubAllGlobals();
});

const post = (env: Env, path: string, headers: Record<string, string> = {}) => worker.fetch(new Request(`https://x${path}`, { method: "POST", headers }), env, ctx);

// The sample data: the seed script's SQL, one statement at a time.
function seed(env: Env) {
  const sql = execFileSync("node", ["scripts/demo-seed.mjs"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { sql, run: async () => { for (const s of sql.split(/;\n(?=INSERT|UPDATE)/)) await env.DB.prepare(s.endsWith(";") ? s.slice(0, -1) : s).run(); } };
}

describe("demo off (the real install)", () => {
  it("has no /login/demo and no demo banner", async () => {
    const env = makeEnv(false);
    expect((await post(env, "/login/demo")).status).toBe(404);
    expect((await worker.fetch(new Request("https://x/login/demo"), env, ctx)).status).toBe(404);
    const login = await (await worker.fetch(new Request("https://x/login"), env, ctx)).text();
    expect(login).not.toContain("Enter the demo");
  });

  it("graph() still calls Meta", async () => {
    await graph("/me?fields=username", { headers: { Authorization: "Bearer IGxyz" } });
    expect(fetched).toEqual(["https://graph.instagram.com/v26.0/me?fields=username"]);
  });
});

describe("demo on", () => {
  it("shows one button on /login, and /login/demo signs in without a password", async () => {
    const env = makeEnv(true);
    const page = await (await worker.fetch(new Request("https://x/login"), env, ctx)).text();
    expect(page).toContain("Enter the demo");
    expect(page).toContain('action="/login/demo"');
    expect(page).not.toContain("Log in with Instagram");
    expect(page).not.toContain('type="password"');

    const res = await post(env, "/login/demo");
    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toBe("https://x/admin/dashboard");
    const cookie = res.headers.get("Set-Cookie")!.split(";")[0];
    expect(cookie).toMatch(/^dms_session=\d+\.[0-9a-f]{64}$/);

    const dash = await worker.fetch(new Request("https://x/admin/dashboard", { headers: { Cookie: cookie } }), env, ctx);
    expect(dash.status).toBe(200);
    expect(await dash.text()).toContain("Demo with sample data: nothing is sent to Instagram.");
    expect(fetched).toEqual([]);
  });

  it("closes the doors to Meta and Manychat", async () => {
    const env = makeEnv(true);
    for (const p of ["/meta", "/manychat", "/auth/start", "/auth/login"]) expect((await post(env, p)).status).toBe(404);
  });

  it("makes no network call from graph() or the send paths, and the answers look like successes", async () => {
    const env = makeEnv(true);
    await worker.fetch(new Request("https://x/login"), env, ctx); // an entry point switches the demo on
    const h = { headers: { Authorization: "Bearer demo-token" } };
    expect(await sendText("demo-token", "555", "hi")).toMatch(/^demo_/);
    expect(await privateReply("demo-token", "demo_555_1", "hello")).toMatchObject({ lead_id: "555", mid: expect.stringMatching(/^demo_/) });
    expect(await graph("/me/media?fields=id", h)).toEqual({ data: [] });
    expect(await graph<{ username: string }>("/me?fields=username", h)).toMatchObject({ username: "directo.demo" });
    expect(fetched).toEqual([]);
  });

  it("never lets the AI on", () => {
    useDemo(true);
    expect(aiBlocker({ ANTHROPIC_API_KEY: "sk-real" }, "a finished script")).toMatch(/off in the demo/);
  });

  it("the media route serves the sample files (and ranges), and no other URL is fetched", async () => {
    const env = makeEnv(true);
    useDemo(true);
    const bytes = new Uint8Array(1000).map((_, i) => i % 251);
    const assets = { fetch: vi.fn(async (r: Request) => (new URL(r.url).pathname === "/media/clip2.mp4" ? new Response(bytes) : new Response("nope", { status: 404 }))) } as unknown as Fetcher;
    const add = async (mid: string, parts: unknown) => {
      await env.DB.prepare(`INSERT INTO leads (subscriber_id, created_at) VALUES ('1', 1) ON CONFLICT DO NOTHING`).run();
      return (await env.DB.prepare(`INSERT INTO messages (subscriber_id, role, text, created_at, mid, attachments) VALUES ('1', 'lead', '[video]', 1, ?1, ?2) RETURNING id`).bind(mid, JSON.stringify(parts)).first<{ id: number }>())!.id;
    };
    const ok = await add("demo_a", [{ type: "video", url: "demo:clip2.mp4", preview: "demo:clip2.jpg" }]);
    const res = await mediaRoute(env.DB, new Request(`https://x/admin/media/${ok}/0`), `/admin/media/${ok}/0`, false, Date.now(), assets);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("video/mp4");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    const part = await mediaRoute(env.DB, new Request(`https://x/admin/media/${ok}/0`, { headers: { Range: "bytes=10-19" } }), `/admin/media/${ok}/0`, false, Date.now(), assets);
    expect(part.status).toBe(206);
    expect(part.headers.get("Content-Range")).toBe("bytes 10-19/1000");
    expect(new Uint8Array(await part.arrayBuffer())).toEqual(bytes.slice(10, 20));
    // A poster that isn't there, and an Instagram URL: nothing is fetched, the answer is 404.
    expect((await mediaRoute(env.DB, new Request(`https://x/admin/media/${ok}/0/thumb`), `/admin/media/${ok}/0/thumb`, false, Date.now(), assets)).status).toBe(404);
    const ig = await add("demo_b", [{ type: "image", url: "https://scontent.cdninstagram.com/a.jpg" }]);
    expect((await mediaRoute(env.DB, new Request(`https://x/admin/media/${ig}/0`), `/admin/media/${ig}/0`, false, Date.now(), assets)).status).toBe(404);
    expect(fetched).toEqual([]);
  });

  it("serves /demo-media/ from the assets, and only in demo", async () => {
    const assets = { fetch: vi.fn(async () => new Response("x", { status: 200 })) } as unknown as Fetcher;
    const demo = { ...makeEnv(true), ASSETS: assets };
    const ok = await worker.fetch(new Request("https://x/demo-media/voice1.m4a"), demo, ctx);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Content-Type")).toBe("audio/mp4");
    expect((await worker.fetch(new Request("https://x/demo-media/secret.txt"), demo, ctx)).status).toBe(404);
    expect((await worker.fetch(new Request("https://x/demo-media/voice1.m4a"), { ...makeEnv(false), ASSETS: assets }, ctx)).status).toBe(404);
  });

  it("resolveThread never asks Instagram", async () => {
    const env = makeEnv(true);
    useDemo(true);
    const rows = [{ id: 1, subscriber_id: "1", role: "lead", text: "[video]", created_at: 1, mid: "demo_x", attachments: "[]" }] as unknown as MediaRow[];
    await resolveThread(env.DB, "demo-token", "1", rows, Date.now());
    expect(fetched).toEqual([]);
  });
});

describe("the seed and the cron tick", () => {
  it("only points at media files that exist", () => {
    const sql = execFileSync("node", ["scripts/demo-seed.mjs"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const files = new Set([...sql.matchAll(/demo:([a-z0-9]+\.(?:mp4|jpg|m4a))/g)].map((m) => m[1]));
    expect(files.size).toBeGreaterThan(5);
    for (const f of files) expect(existsSync(`demo/public/media/${f}`), f).toBe(true);
    for (const f of [...DEMO_VIDEOS.flatMap((c) => [`${c}.mp4`, `${c}.jpg`]), ...DEMO_PHOTOS.map((p) => `${p}.jpg`), ...DEMO_VOICES.map((v) => `${v}.m4a`)]) expect(existsSync(`demo/public/media/${f}`), f).toBe(true);
  });

  it("the minute tick adds comments, DMs and sends without a network call", async () => {
    const env = makeEnv(true);
    await seed(env).run();
    useDemo(true);
    const count = async (t: string) => (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first<{ n: number }>())!.n;
    const before = { m: await count("messages"), l: await count("leads"), s: await count("flow_sends"), c: await count("comments") };
    expect(before.l).toBeGreaterThan(300);
    for (let i = 0; i < 6; i++) await demoTick(env, Date.now() + i * 60_000);
    expect(await count("messages")).toBeGreaterThan(before.m);
    expect(await count("leads")).toBeGreaterThan(before.l);
    expect(await count("errors")).toBe(0);
    expect(fetched).toEqual([]);
    // A tick through the real scheduled handler is the same.
    const tick = vi.fn();
    await worker.scheduled({} as ScheduledController, env, { waitUntil: (p: Promise<unknown>) => tick(p) } as unknown as ExecutionContext);
    await tick.mock.calls[0][0];
    expect(fetched).toEqual([]);
  });
});
