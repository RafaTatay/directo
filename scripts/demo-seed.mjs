// Sample data for the public demo (scripts/demo.sh): eight automations with real node graphs, about 600 contacts over the
// last 60 days, comments, sends, opens and clicks so Home's charts look full, tags, and about 40 recent Inbox conversations
// where most carry media (photos, videos, shared reels, story replies with video, voice notes) pointing at the sample files
// in demo/public/media ("demo:<file>", served by the Worker's own assets), plus bot replies with buttons. Everybody here is
// made up; the account is the fictional @directo.demo. Prints SQL. Deterministic apart from the clock.
// (scripts/preview-seed.mjs is the smaller seed for `npm run preview`; this one is built on the same ideas.)
let x = 7;
const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const now = Date.now(), DAY = 864e5, HOUR = 36e5, MIN = 6e4;
const q = (s) => (s === null || s === undefined ? "NULL" : "'" + String(s).replace(/'/g, "''") + "'");
const out = [];
const sql = (s) => out.push(s);

const ACCOUNT_ID = "17841400000000001";
const LINK = "https://example.com/guide";
const VIDEOS = ["clip1", "clip2", "clip3", "clip4", "clip5"];
const PHOTOS = ["photo1", "photo2", "photo3", "photo4", "photo5", "photo6"];
const VOICES = ["voice1", "voice2"];
const demo = (f) => `demo:${f}`;
const photo = () => ({ type: "image", url: demo(`${pick(PHOTOS)}.jpg`), mime: "image/jpeg" });
const video = () => { const c = pick(VIDEOS); return { type: "video", url: demo(`${c}.mp4`), preview: demo(`${c}.jpg`), mime: "video/mp4" }; };
const voice = () => ({ type: "audio", url: demo(`${pick(VOICES)}.m4a`), mime: "audio/mp4" });
const reel = () => {
  const c = pick(VIDEOS);
  return { type: "reel", id: `demo_reel_${c}`, link: `https://www.instagram.com/reel/Demo${c}${Math.floor(rnd() * 900 + 100)}/`, url: demo(`${c}.mp4`), preview: demo(`${c}.jpg`), title: pick(["POV: your DMs answer themselves", "3 automations I'd set up first", "how I reply to 400 comments a day", "the setup behind my link in bio"]), author: pick(["creator.lab", "nina.builds", "dailyreels.co", "maya.makes"]) };
};
const storyVideo = () => { const c = pick(VIDEOS); return { type: "story_reply", url: demo(`${c}.mp4`), preview: demo(`${c}.jpg`), mime: "video/mp4" }; };

const firsts = ["Maya","Leo","Nina","Omar","Priya","Theo","Ines","Kofi","Sana","Luca","Aiko","Dex","Remy","Wes","Zoe","Noor","Eli","Tess","Hugo","Mira","Jonas","Lena","Cleo","Ivan","Sofia","Mateo","Yara","Finn","Amara","Ravi"];
const lasts = ["Park","Okafor","Silva","Novak","Haddad","Lindqvist","Moreau","Tanaka","Reyes","Boateng","Kaur","Fischer","Costa","Ortiz","Lund","Rossi","Mensah","Weber"];

// ---------- Automations ----------
// [id, source, keyword, name, media_id, public_reply, first message, button, button url, second message, weight of new contacts]
const autos = [
  { id: 1, source: "comment", kw: "AGENT", name: "AI receptionist build", media: "demo_reel_clip1", reply: "Sent you a DM 📩\nCheck your inbox!\nDM'd you the details", m0: "yooo thanks for commenting 🙌 here's the AI receptionist build you asked for. want the link?", cta: "Get the build", m1: "here it is, everything in one page. reply here if you get stuck!", w: 0.30, folder: null },
  { id: 2, source: "comment", kw: "EDIT", name: "Claude video editor", media: "demo_reel_clip2", reply: "On its way to your DMs 🎬\nSent! Check your messages", m0: "hey! saw your comment. i can send the video editor walkthrough, want it?", cta: "Open the walkthrough", m1: "done. this one takes about 10 minutes to set up", w: 0.20, folder: null },
  { id: 3, source: "comment", kw: "GUIDE", name: "Creator starter guide", media: null, reply: "Sent ✅\nCheck your DMs", m0: "the creator starter guide, as promised. tap below and i'll send it", cta: "Open the guide", m1: "enjoy! tell me which part helped most", w: 0.14, folder: null },
  { id: 4, source: "comment", kw: "TEMPLATE", name: "Notion template giveaway", media: "demo_reel_clip4", reply: "Check your DMs 🎁", m0: "you're in! the template is one tap away", cta: "Get the template", m1: "duplicate it to your workspace and you're set", w: 0.10, folder: "Giveaways" },
  { id: 5, source: "story", kw: "*", name: "Story reply: send the template", media: null, reply: null, m0: "thanks for replying to my story 🙏 want the template I mentioned?", cta: "Send it", m1: "here you go, hope it helps", w: 0.12, folder: null },
  { id: 6, source: "dm", kw: "PRICING, price, cost", name: "Pricing question", media: null, reply: null, m0: "good question. the starter plan is free, and I can walk you through the paid one. what do you need?", cta: "See pricing", m1: "everything is on this page, no surprises", w: 0.08, folder: null },
];
const draftAuto = { id: 7, source: "comment", kw: "HOOKS", name: "Viral hook library (draft)", m0: "50 hooks that stopped the scroll. want the pack?", cta: "Get the hooks", m1: "here's the pack" };
const offAuto = { id: 8, source: "dm", kw: "COURSE", name: "Course waitlist (paused)", m0: "the course opens soon. want a spot on the waitlist?", cta: "Join the waitlist", m1: "you're on the list" };

const graphOf = (a, delay = false) => {
  const nodes = [
    { id: "trigger", kind: "trigger", x: 0, y: 120, data: {} },
    { id: "m0", kind: "message", x: 340, y: 60, data: { bubbles: [{ text: a.m0, buttons: [{ id: "b00", title: "Send me the link" }] }], quick_replies: [] } },
  ];
  const edges = [{ from: "trigger", port: "next", to: "m0" }];
  if (delay) {
    nodes.push({ id: "d1", kind: "delay", x: 700, y: 60, data: { seconds: 86400 } });
    nodes.push({ id: "m1", kind: "message", x: 1000, y: 60, data: { bubbles: [{ text: a.m1, buttons: [{ id: "b10", title: a.cta, url: LINK }] }], quick_replies: [] } });
    edges.push({ from: "m0", port: "b00", to: "d1" }, { from: "d1", port: "next", to: "m1" });
  } else {
    nodes.push({ id: "m1", kind: "message", x: 700, y: 60, data: { bubbles: [{ text: a.m1, buttons: [{ id: "b10", title: a.cta, url: LINK }] }], quick_replies: [] } });
    edges.push({ from: "m0", port: "b00", to: "m1" });
  }
  return { nodes, edges };
};

const more1 = JSON.stringify([{ id: "t2", source: "dm", keyword: "AGENT", media_id: null, public_reply: null }]);
for (const a of autos) {
  const created = now - (58 - a.id * 3) * DAY;
  sql(`INSERT INTO triggers (id, source, keyword, media_id, name, dm, public_reply, enabled, created_at, published_at, updated_at, folder, more) VALUES (${a.id}, ${q(a.source)}, ${q(a.kw)}, ${q(a.media)}, ${q(a.name)}, ${q(a.m0)}, ${q(a.reply)}, 1, ${created}, ${created}, ${now - a.id * DAY}, ${q(a.folder)}, ${a.id === 1 ? q(more1) : "NULL"});`);
  const g = graphOf(a);
  for (const n of g.nodes) sql(`INSERT INTO flow_nodes (trigger_id, id, kind, data, x, y) VALUES (${a.id}, ${q(n.id)}, ${q(n.kind)}, ${q(JSON.stringify(n.data))}, ${n.x}, ${n.y});`);
  for (const e of g.edges) sql(`INSERT INTO flow_edges (trigger_id, from_id, port, to_id) VALUES (${a.id}, ${q(e.from)}, ${q(e.port)}, ${q(e.to)});`);
}
{
  // The draft: never published, its graph lives as JSON on the row.
  const a = draftAuto, g = graphOf(a);
  const draft = { trigger: { source: "comment", keyword: a.kw, media_id: null, public_reply: "Sent! Check your DMs 🎣" }, more: [], nodes: g.nodes, edges: g.edges };
  sql(`INSERT INTO triggers (id, source, keyword, name, dm, enabled, created_at, updated_at, draft) VALUES (${a.id}, 'comment', ${q(a.kw)}, ${q(a.name)}, ${q(a.m0)}, 0, ${now - 2 * DAY}, ${now - 3 * HOUR}, ${q(JSON.stringify(draft))});`);
  // The paused one: published once, then switched off.
  const o = offAuto, og = graphOf(o, true);
  sql(`INSERT INTO triggers (id, source, keyword, name, dm, enabled, created_at, published_at, updated_at) VALUES (${o.id}, 'dm', ${q(o.kw)}, ${q(o.name)}, ${q(o.m0)}, 0, ${now - 40 * DAY}, ${now - 40 * DAY}, ${now - 12 * DAY});`);
  for (const n of og.nodes) sql(`INSERT INTO flow_nodes (trigger_id, id, kind, data, x, y) VALUES (8, ${q(n.id)}, ${q(n.kind)}, ${q(JSON.stringify(n.data))}, ${n.x}, ${n.y});`);
  for (const e of og.edges) sql(`INSERT INTO flow_edges (trigger_id, from_id, port, to_id) VALUES (8, ${q(e.from)}, ${q(e.port)}, ${q(e.to)});`);
}

// ---------- People ----------
const tagFor = { 1: "ai receptionist", 2: "video editor", 3: "starter guide", 4: "template", 5: "story", 6: "pricing" };
const CHAT = ["hey saw your reel, how do i start?", "love the content", "can you help with my channel", "how long does the setup take?", "is this still open?", "do you have a guide for beginners?", "this is exactly what i needed", "quick question about pricing"];
const THANKS = ["this is sick ty", "wait how do i set it up", "appreciate it!!", "do you have one for editors", "got it, thank you 🙏", "ok trying it tonight"];
const BOT_FOLLOW = ["anytime, lmk how it goes", "glad it helps! shout if you get stuck", "nice, tell me what you build with it"];
const VOICE_TEXT = ["hey, i couldn't find the link you mentioned, can you send it again?", "quick question about how the automations work with stories", "i run a small bakery page, would this work for me?", "thanks so much for the guide, super helpful"];
let mid = 0, sendId = 0, lead = 0;
const nextMid = () => `demo_m${++mid}`;
const msg = (id, role, text, t, parts) => sql(`INSERT INTO messages (subscriber_id, role, text, created_at, mid${parts ? ", attachments" : ""}) VALUES (${q(id)}, ${q(role)}, ${q(text)}, ${t}, '${nextMid()}'${parts ? `, ${q(JSON.stringify(parts))}` : ""});`);

// The part of a conversation after the automation: media from the lead and replies, for the recent Inbox threads.
function rich(id, t) {
  const r = rnd();
  const scenarios = [
    () => { msg(id, "lead", "[image]", t, [photo()]); msg(id, "lead", "this is my current setup, thoughts?", t + 40_000); msg(id, "bot", "love it. next step is connecting your comments, i'll walk you through", t + 11 * MIN); },
    () => { msg(id, "lead", "[video]", t, [video()]); msg(id, "lead", "here's a clip of what i post", t + 30_000); msg(id, "bot", "nice pacing 🔥 the hook is strong, keep the first 2 seconds like that", t + 14 * MIN); },
    () => { msg(id, "lead", "[shared a reel]", t, [reel()]); msg(id, "lead", "this is the style i want to copy", t + 25_000); msg(id, "bot", "great reference! we can build the same flow around it", t + 9 * MIN); },
    () => { msg(id, "lead", "[replying to your story] where can i get this?", t, [storyVideo()]); msg(id, "bot", "good timing, want the template?\n[buttons: Send it | Not now]", t + 5_000); msg(id, "lead", "[tapped] Send it", t + 3 * MIN); msg(id, "bot", "here you go 👇\n[buttons: Open the template (" + LINK + ")]", t + 3 * MIN + 4_000); },
    () => { msg(id, "lead", `[voice note] "${pick(VOICE_TEXT)}"`, t, [voice()]); msg(id, "bot", "got your voice note, give me a minute and i'll answer properly", t + 8 * MIN); },
    () => { msg(id, "bot", "want me to send the starter guide?\n[buttons: Yes please | Maybe later]", t); msg(id, "lead", "[tapped] Yes please", t + 2 * MIN); msg(id, "bot", "sent! check your DMs again in a sec", t + 2 * MIN + 3_000); },
    () => { msg(id, "lead", "[image]", t, [photo()]); msg(id, "lead", "[image]", t + 10_000, [photo()]); msg(id, "lead", "which of these works better as a cover?", t + 40_000); },
  ];
  if (r < 0.9) pick(scenarios)();
  else msg(id, "lead", pick(CHAT), t);
}

function person(at, richThread) {
  const id = String(17841410000000 + ++lead);
  const first = pick(firsts), last = pick(lasts), named = rnd() < 0.8;
  const user = (first + (rnd() < 0.5 ? "." : "_") + last).toLowerCase() + (rnd() < 0.4 ? Math.floor(rnd() * 90) : "");
  const state = richThread ? "lead" : pick(["opener", "opener", "lead", "qualify", "pitch", "link_sent"]);
  sql(`INSERT INTO leads (subscriber_id, username, first_name, created_at, last_inbound_at, stage) VALUES (${q(id)}, ${q(user)}, ${named ? q(first + " " + last) : "NULL"}, ${at}, ${at}, ${q(state)});`);
  const r = rnd();
  let acc = 0;
  const auto = autos.find((a) => (acc += a.w) > r) ?? null;
  let t = at;
  if (auto && rnd() < 0.88) {
    const viaDm = auto.id === 1 && rnd() < 0.2;
    const via = viaDm ? "t2" : "main";
    if (auto.source === "comment" && !viaDm) {
      const cid = `demo_c${id}`;
      const kw = auto.kw.split(",")[0].trim();
      sql(`INSERT INTO comments (comment_id, subscriber_id, username, media_id, text, trigger_id, status, created_at, sent_at) VALUES (${q(cid)}, ${q(id)}, ${q(user)}, ${q(auto.media ?? "demo_reel_clip3")}, ${q(kw + pick([" please", "!", " 🙏", ""]))}, ${auto.id}, ${rnd() < 0.03 ? "'failed'" : "'sent'"}, ${t}, ${t + 2000});`);
      msg(id, "lead", `[commented on your post] ${kw}`, t);
    } else if (auto.source === "story") msg(id, "lead", "[replying to your story] need this", t, rnd() < 0.5 ? [storyVideo()] : null);
    else msg(id, "lead", viaDm ? "agent" : pick(["pricing?", "how much is it", "what does it cost"]), t);
    sql(`INSERT INTO flow_starts (trigger_id, subscriber_id, status, created_at, via) VALUES (${auto.id}, ${q(id)}, 'sent', ${t + 2000}, ${q(via)});`);
    const seen = rnd() < 0.64, tapped = seen && rnd() < 0.7, linked = tapped && rnd() < 0.55, replied = rnd() < (tapped ? 0.45 : 0.12);
    const s0 = ++sendId;
    sql(`INSERT INTO flow_sends (id, trigger_id, node_id, part, subscriber_id, status, mid, seen_at, created_at) VALUES (${s0}, ${auto.id}, 'm0', 0, ${q(id)}, 'sent', 'demo_f${s0}', ${seen ? t + 3 * MIN : "NULL"}, ${t + 2000});`);
    sql(`INSERT INTO messages (subscriber_id, role, text, created_at, mid) VALUES (${q(id)}, 'bot', ${q(auto.m0 + "\n[buttons: Send me the link]")}, ${t + 2000}, 'demo_f${s0}');`);
    if (tapped) {
      sql(`INSERT INTO flow_taps (send_id, port, created_at, done_at) VALUES (${s0}, 'b00', ${t + 4 * MIN}, ${t + 4 * MIN});`);
      sql(`INSERT INTO messages (subscriber_id, role, text, created_at, mid) VALUES (${q(id)}, 'lead', '[tapped] Send me the link', ${t + 4 * MIN}, ${q(`pb:${id}:${s0}`)});`);
      const s1 = ++sendId;
      sql(`INSERT INTO flow_sends (id, trigger_id, node_id, part, subscriber_id, status, mid, url, urls, seen_at, clicked_at, created_at) VALUES (${s1}, ${auto.id}, 'm1', 0, ${q(id)}, 'sent', 'demo_f${s1}', ${q(LINK)}, ${q(JSON.stringify({ b10: LINK }))}, ${t + 5 * MIN}, ${linked ? t + 6 * MIN : "NULL"}, ${t + 4 * MIN + 2000});`);
      sql(`INSERT INTO messages (subscriber_id, role, text, created_at, mid) VALUES (${q(id)}, 'bot', ${q(auto.m1 + `\n[buttons: ${auto.cta} (${LINK})]`)}, ${t + 4 * MIN + 2000}, 'demo_f${s1}');`);
      if (linked) sql(`INSERT INTO flow_taps (send_id, port, created_at, done_at) VALUES (${s1}, 'b10', ${t + 6 * MIN}, ${t + 6 * MIN});`);
      t += 4 * MIN + 2000;
    }
    if (replied) { msg(id, "lead", pick(THANKS), t + 16 * MIN); if (rnd() < 0.6) msg(id, "bot", pick(BOT_FOLLOW), t + 36 * MIN); t += 36 * MIN; }
    if (rnd() < 0.8) sql(`INSERT OR IGNORE INTO lead_tags (subscriber_id, tag, created_at) VALUES (${q(id)}, ${q(tagFor[auto.id])}, ${at});`);
    if (richThread) rich(id, Math.min(now - 2 * MIN, t + 25 * MIN + Math.floor(rnd() * 3 * HOUR)));
  } else {
    if (richThread) rich(id, at);
    else {
      msg(id, "lead", pick(CHAT), at);
      if (rnd() < 0.5) { msg(id, "bot", pick(["yo! what are you working on?", "thanks for writing, tell me more", "hey! happy to help, what's your goal?"]), at + 30 * MIN); if (rnd() < 0.5) msg(id, "lead", pick(["trying to grow my page", "i want to automate my replies", "just exploring for now"]), at + 50 * MIN); }
    }
  }
  if (rnd() < 0.08) sql(`INSERT OR IGNORE INTO lead_tags (subscriber_id, tag, created_at) VALUES (${q(id)}, ${q(pick(["member", "hot", "agency"]))}, ${at});`);
  if (richThread && rnd() < 0.12) sql(`UPDATE leads SET status = 'paused', paused_reason = 'manual_reply', paused_at = ${at + 30 * MIN} WHERE subscriber_id = ${q(id)};`);
}

// 60 days: growth, quieter weekends, two viral days; the last two days get ~20 conversations each (the Inbox).
for (let d = 59; d >= 0; d--) {
  const dow = new Date(now - d * DAY).getUTCDay();
  const base = 3 + (59 - d) * 0.2 + (dow === 0 || dow === 6 ? -2 : 1.5) + (d === 18 ? 30 : 0) + (d === 6 ? 22 : 0);
  const recent = d <= 1;
  const n = recent ? 20 : Math.max(1, Math.round(base * (0.7 + rnd() * 0.6)));
  for (let i = 0; i < n; i++) {
    const at = recent ? now - Math.floor((d * 24 + 1 + rnd() * 22) * HOUR) : now - d * DAY - Math.floor(rnd() * 20 * HOUR) - HOUR;
    if (at > now - 10 * MIN) continue;
    person(at, recent);
  }
  // Comments nobody's automation answered (emoji, chatter), for the Recent comments feed.
  for (let i = 0; i < (d < 20 ? 2 : 1); i++) {
    const at = now - d * DAY - Math.floor(rnd() * 18 * HOUR) - HOUR;
    const lid = String(17841420000000 + ++lead), user = (pick(firsts) + "_" + pick(lasts)).toLowerCase();
    sql(`INSERT INTO comments (comment_id, subscriber_id, username, media_id, text, status, created_at) VALUES ('demo_x${lid}', ${q(lid)}, ${q(user)}, 'demo_reel_clip3', ${q(pick(["🔥🔥🔥", "love this", "so good", "need this in my life", "😍", "following!"]))}, 'ignored', ${at});`);
  }
}
// Keep the 24h window and the preview line honest: a lead's last inbound is their newest message from them.
sql(`UPDATE leads SET last_inbound_at = COALESCE((SELECT MAX(created_at) FROM messages m WHERE m.role = 'lead' AND m.subscriber_id = leads.subscriber_id), last_inbound_at);`);

// ---------- Settings: the demo "is connected" (nothing real behind it) ----------
const set = (k, v) => sql(`INSERT OR REPLACE INTO settings (key, value) VALUES (${q(k)}, ${q(v)});`);
set("ig_token", "demo-token");
set("ig_token_at", String(now));
set("ig_account_id", ACCOUNT_ID);
set("ig_user_id", ACCOUNT_ID);
set("ig_profile", JSON.stringify({ username: "directo.demo", name: "Directo Demo", pic: null, at: now + 365 * DAY }));
set("autopilot", "false");
console.log(out.join("\n"));
