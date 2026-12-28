import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { parseRiotId } from "../src/lib/henrik";
import { playerReport } from "../src/lib/player-report";
import { breakdown, summarize } from "../src/lib/player-stats";
import { serviceAccount, sessionUid } from "../src/lib/rank-auth";

const account = { name: "Nova", tag: "TST", region: "ap", puuid: "private-id", account_level: 51 };
const id = parseRiotId(account);
const player = {
  ...account,
  team_id: "Red",
  agent: { name: "Jett" },
  stats: {
    kills: 20,
    deaths: 10,
    assists: 8,
    score: 4100,
    damage: { dealt: 2900 },
    headshots: 25,
    bodyshots: 65,
    legshots: 10,
  },
};
const match = {
  metadata: { match_id: "one", started_at: "2026-03-14T00:00:00Z", map: { name: "Ascent" }, is_completed: true },
  teams: [{ team_id: "Red", won: true, rounds: { won: 13, lost: 7 } }],
  players: [player, { puuid: "x", name: "Star", tag: "ALT" }],
};
const team = {
  name: "Our Team",
  tag: "OUR",
  current_season: {
    name: "Act 1",
    enrolled: true,
    placement: { points: 400, division: 4, conference: "South Asia" },
    stats: { wins: 4, losses: 1, rounds: { won: 57, lost: 33 } },
  },
  member: [account.puuid, "x", "y"].map((puuid) => ({ puuid, role: { name: "Member" }, joined_at: "2026-03-07" })),
};
const originalFetch = globalThis.fetch,
  originalKey = process.env.HENRIK_API_KEY;
afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.HENRIK_API_KEY;
  else process.env.HENRIK_API_KEY = originalKey;
});

function mockReport(matchesStatus = 200, premierStatus = 200) {
  process.env.HENRIK_API_KEY = "test";
  const paths: string[] = [];
  globalThis.fetch = async (url) => {
    const path = String(url).split("/valorant/")[1];
    paths.push(path);
    const status = path.includes("/matches/") ? matchesStatus : path.includes("/premier/") ? premierStatus : 200;
    const data = path.includes("/account/")
      ? account
      : path.includes("/mmr/")
        ? { account, current: { tier: { id: 16 }, rr: 25, last_change: -12 }, peak: { tier: { id: 20 } } }
        : path.includes("/matches/")
          ? [match, { ...match, metadata: { ...match.metadata, is_completed: false } }, { ...match, players: [] }]
          : team;
    return Response.json({ status, data }, { status });
  };
  return paths;
}

test("reports use the player's shard and only expose completed games and available roster names", async () => {
  const paths = mockReport();
  const report = await playerReport(id);
  assert.ok(paths.includes("v4/by-puuid/matches/ap/pc/private-id?mode=competitive&size=10"));
  assert.ok(paths.includes("v2/premier/players/ap/private-id"));
  assert.equal(report.peak, 20);
  assert.equal(report.lastChange, -12);
  assert.equal(report.matches?.length, 1);
  assert.equal(report.matches?.[0].damage, 2900);
  assert.equal(report.premier?.points, 400);
  assert.deepEqual(
    report.premier?.roster.map((x) => x.name),
    ["Nova#TST", "Star#ALT", "Member 3"],
  );
  assert.equal(JSON.stringify(report).includes(account.puuid), false);
});

test("a rate limit on history leaves the rank intact and an absent team is a normal result", async () => {
  mockReport(429, 404);
  const report = await playerReport(id);
  assert.equal(report.tier, 16);
  assert.equal(report.matches, null);
  assert.ok(report.issues.matches);
  assert.equal(report.premier, null);
  assert.equal(report.issues.premier, undefined);
});

test("aggregate by rounds and hits, include draws and avoid dividing by zero", async () => {
  mockReport();
  const [line] = (await playerReport(id)).matches!;
  const other = {
    ...line,
    agent: "Sage",
    won: 13,
    lost: 13,
    result: "D" as const,
    deaths: 0,
    score: 5100,
    damage: 1700,
    head: 5,
    body: 10,
    leg: 5,
  };
  const totals = summarize([line, other]);
  assert.equal(totals.acs, 200);
  assert.equal(totals.adr, 100);
  assert.equal(totals.hs, "25%");
  assert.equal(totals.rate, "50%");
  assert.equal(totals.kd, "4.00");
  assert.equal(totals.draws, 1);
  assert.equal(breakdown([line, other], "map")[0].count, 2);
  assert.equal(breakdown([line, other], "agent")[1].kd, "—");
  assert.equal(summarize([]).hs, "—");
});

test("accepts common Vercel service key formats and rejects mismatched projects", () => {
  const raw = JSON.stringify({
    project_id: "example",
    client_email: "sample@example.com",
    private_key: "foo\\nbar",
  });
  for (const value of [
    raw,
    JSON.stringify(raw),
    Buffer.from(raw).toString("base64"),
    Buffer.from(JSON.stringify(JSON.parse(raw), null, 2)).toString("base64"),
    "'" + raw + "'",
  ]) {
    assert.equal(serviceAccount(value, "example").privateKey, "foo\nbar");
  }
  assert.throws(() => serviceAccount(raw, "wrong"), { status: 503 });
  assert.throws(() => serviceAccount("invalid", "example"), { status: 503 });
});

test("missing and disabled sessions cannot access player data", async () => {
  await assert.rejects(sessionUid(new Request("http://localhost")), { status: 401 });
  const original = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "localhost:9199";
  try {
    globalThis.fetch = async () => Response.json({ users: [{ localId: "player", disabled: true }] });
    await assert.rejects(
      sessionUid(new Request("http://localhost", { headers: { Authorization: "Bearer test" } })),
      { status: 401 },
    );
  } finally {
    if (original === undefined) delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    else process.env.FIREBASE_AUTH_EMULATOR_HOST = original;
  }
});
