// Demo mode's every-minute tick (the scheduled handler calls it instead of the real jobs): 1-3 new fake events so an open
// Inbox and the Home page keep moving. A comment runs through the real comment-to-DM code (handleComment -> the flow
// engine -> graph(), which answers locally in demo), a keyword DM through the real DM-keyword flow, so the tables fill
// exactly as they do for real traffic. Cheap on purpose: a handful of queries per event.

import { saveParts, type Part } from "./attachments";
import { handleComment } from "./comments";
import { DEMO_PHOTOS, DEMO_PREFIX, DEMO_VIDEOS, DEMO_VOICES } from "./demo";
import { recordInbound } from "./db";
import { inboundFlow, pendingFlow, recordBot } from "./flows";
import { ping } from "./live";
import type { MetaEvent } from "./meta";
import { withSettings } from "./settings";
import type { Env } from "./setter";

export const DEMO_TOKEN = "demo-token"; // seeded as setting ig_token so every "connected" check passes; graph() never sends it anywhere

const FIRST = ["Maya", "Leo", "Nina", "Omar", "Priya", "Theo", "Ines", "Kofi", "Sana", "Luca", "Aiko", "Dex", "Remy", "Zoe", "Noor", "Eli", "Tess", "Hugo", "Mira", "Jonas", "Lena", "Rafa", "Cleo", "Ivan"];
const LAST = ["Park", "Okafor", "Silva", "Novak", "Haddad", "Moreau", "Tanaka", "Reyes", "Boateng", "Kaur", "Fischer", "Costa", "Ortiz", "Lund"];
const CHAT = ["hey saw your reel, how do i start?", "love the content, quick question", "is this still open?", "can you help with my channel", "how long does the setup take?", "this is exactly what i needed", "do you have a guide for beginners?"];
const VOICE_NOTES = ["hey, i couldn't find the link you mentioned, can you send it again?", "quick question about how the automations work with stories"];
const REPLIES = ["thanks for writing! here's the short version 👇", "yo, glad you asked. give me a sec and i'll send the details", "appreciate it! what are you working on right now?"];

const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const num = (n: number) => Math.floor(Math.random() * n);
const newId = (now: number, i: number) => `17842${now}${i}`;
const mid = () => `demo_${Math.random().toString(36).slice(2, 12)}`;

function person(): { username: string; name: string } {
  const first = pick(FIRST), last = pick(LAST);
  return { username: `${first}${Math.random() < 0.5 ? "." : "_"}${last}`.toLowerCase() + (Math.random() < 0.4 ? num(90) : ""), name: `${first} ${last}` };
}

// The part a media DM carries (the proxy serves "demo:<file>" from the Worker's own assets, src/attachments.ts).
function mediaDm(): { text: string; parts: Part[] } | null {
  const r = Math.random();
  if (r < 0.3) return { text: "[image]", parts: [{ type: "image", url: `${DEMO_PREFIX}${pick(DEMO_PHOTOS)}.jpg`, mime: "image/jpeg" }] };
  if (r < 0.45) {
    const c = pick(DEMO_VIDEOS);
    return { text: "[video]", parts: [{ type: "video", url: `${DEMO_PREFIX}${c}.mp4`, preview: `${DEMO_PREFIX}${c}.jpg`, mime: "video/mp4" }] };
  }
  if (r < 0.55) return { text: `[voice note] "${pick(VOICE_NOTES)}"`, parts: [{ type: "audio", url: `${DEMO_PREFIX}${pick(DEMO_VOICES)}.m4a`, mime: "audio/mp4" }] };
  return null;
}

async function fakeComment(env: Env, now: number, i: number): Promise<void> {
  const { results } = await env.DB.prepare(`SELECT keyword, media_id FROM triggers WHERE enabled = 1 AND deleted_at IS NULL AND source = 'comment'`).all<{ keyword: string; media_id: string | null }>();
  const t = results.length ? pick(results) : null;
  if (!t) return;
  const kw = t.keyword.split(",")[0].trim();
  if (!kw || kw === "*") return;
  const who = person();
  const lead = newId(now, i);
  await handleComment(env.DB, DEMO_TOKEN, env.SKOOL_LINK, { comment_id: `demo_${lead}_${i}`, lead_id: lead, username: who.username, media_id: t.media_id ?? "demo_reel_1", text: pick([`${kw}`, `${kw} please!`, `${kw} 🙏`, `${kw}!!`]) }, now);
  await env.DB.prepare(`UPDATE leads SET first_name = COALESCE(first_name, ?2) WHERE subscriber_id = ?1`).bind(lead, who.name).run();
  if (Math.random() < 0.55) await env.DB.prepare(`UPDATE flow_sends SET seen_at = ?2 WHERE subscriber_id = ?1 AND seen_at IS NULL`).bind(lead, now + 20_000).run(); // "opened"
  if (Math.random() < 0.3) await recordInbound(env.DB, { subscriber_id: lead, username: who.username, first_name: who.name, text: pick(["yes please!", "send it over 🙌", "this is great, thank you"]), mid: mid() }, now + 15_000);
  await ping(env, lead);
}

async function fakeDm(env: Env, now: number, i: number): Promise<void> {
  const who = person();
  const lead = newId(now, i);
  const m = mid();
  // Half the time a DM keyword that starts a real automation; otherwise chat, sometimes with a photo, video or voice note.
  const dm = Math.random() < 0.5 ? await env.DB.prepare(`SELECT keyword FROM triggers WHERE enabled = 1 AND deleted_at IS NULL AND source = 'dm' LIMIT 1`).first<{ keyword: string }>() : null;
  const kw = dm?.keyword.split(",")[0].trim();
  const media = kw && kw !== "*" ? null : mediaDm();
  const text = kw && kw !== "*" ? `${kw}?` : (media?.text ?? pick(CHAT));
  const fresh = await recordInbound(env.DB, { subscriber_id: lead, username: who.username, first_name: who.name, text, mid: m, pending: pendingFlow({ text, isNew: true }, now) }, now);
  if (!fresh) return;
  if (media) await saveParts(env.DB, m, media.parts);
  if (kw && kw !== "*") {
    const ev: MetaEvent = { kind: "inbound", lead_id: lead, mid: m, text, at: now, attachments: [], parts: [], app_id: null };
    await inboundFlow(env, DEMO_TOKEN, ev, undefined, true, now);
  } else if (Math.random() < 0.6) {
    await recordBot(env.DB, lead, pick(REPLIES), mid(), now + 4000).run();
  }
  await ping(env, lead);
}

export async function demoTick(env: Env, now: number): Promise<void> {
  const e = await withSettings(env);
  const n = 1 + num(3);
  for (let i = 0; i < n; i++) {
    try {
      if (Math.random() < 0.6) await fakeComment(e, now, i);
      else await fakeDm(e, now, i);
    } catch (err) {
      console.error("demo event:", err);
    }
  }
}
