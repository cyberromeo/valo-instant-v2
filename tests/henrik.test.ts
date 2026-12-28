import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { parseRiotId, verifyRank } from "../src/lib/henrik";

const player = { name: "Test Player", tag: "EUW", puuid: "player-id", region: "eu", account_level: 42 };
const id = parseRiotId({ name: " Test Player ", tag: "#EUW" });
const account = { status: 200, data: player };
const mmr = {
  status: 200,
  data: {
    account: { puuid: player.puuid },
    peak: { tier: { id: 24 } },
    current: { tier: { id: 18, name: "Diamond 1" }, rr: 0, elo: 1500 },
  },
};
const originalFetch = globalThis.fetch;
const originalKey = process.env.HENRIK_API_KEY;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.HENRIK_API_KEY;
  else process.env.HENRIK_API_KEY = originalKey;
});

function mockLookup(rank: unknown, status = 200) {
  process.env.HENRIK_API_KEY = "test";
  const calls: string[] = [];
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    assert.equal(new Headers(init?.headers).get("Authorization"), "test");
    return calls.length === 1 ? Response.json(account) : Response.json(rank, { status });
  };
  return calls;
}

test("uses v3 PC current tier and preserves zero RR", async () => {
  const calls = mockLookup(mmr);
  const result = await verifyRank(id);
  assert.deepEqual(calls, [
    "https://api.henrikdev.xyz/valorant/v1/account/Test%20Player/EUW",
    "https://api.henrikdev.xyz/valorant/v3/mmr/eu/pc/Test%20Player/EUW",
  ]);
  assert.equal(result.rankTier, 18);
  assert.equal(result.rankName, "Diamond 1");
  assert.equal(result.rr, 0);
  assert.equal(result.region, "EU");
  assert.equal(result.rankVerified, true);
});

test("only an explicit tier zero yields Unranked", async () => {
  mockLookup({ status: 200, data: { ...mmr.data, current: { tier: { id: 0 } } } });
  assert.equal((await verifyRank(id)).rankName, "Unranked");
});

test("rejects missing tiers, mismatched accounts and upstream failures", async () => {
  for (const data of [
    {},
    { ...mmr.data, current: null },
    { ...mmr.data, current: { tier: { id: 99 } } },
    { ...mmr.data, account: { puuid: "other" } },
  ]) {
    mockLookup({ status: 200, data });
    await assert.rejects(verifyRank(id), { status: 502 });
  }
  for (const status of [404, 429, 500]) {
    mockLookup({}, status);
    await assert.rejects(verifyRank(id), { status: status === 500 ? 502 : status });
  }
});

test("missing configuration and invalid IDs fail before lookup", async () => {
  delete process.env.HENRIK_API_KEY;
  await assert.rejects(verifyRank(id), { status: 503 });
  for (const bad of [
    null,
    {},
    { name: [], tag: "test" },
    { name: "../", tag: "test" },
    { name: "Hi", tag: "B" },
  ]) {
    assert.throws(() => parseRiotId(bad), { status: 400 });
  }
});
