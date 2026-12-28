import "server-only";
import { RANKS } from "./ranks";
import { isRegion } from "./constants";

const BASE = "https://api.henrikdev.xyz/valorant";
export const henrikConfigured = () => !!process.env.HENRIK_API_KEY?.trim();

export class LookupError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(path: string, missing: string): Promise<T> {
  const key = process.env.HENRIK_API_KEY?.trim();
  if (!key) throw new LookupError(503, "Live rank lookup is unavailable.");
  const response = await fetch(BASE + path, {
    headers: { Authorization: key, "User-Agent": "valo-instant-v2" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  }).catch(() => {
    throw new LookupError(502, "Could not reach HenrikDev. Try again later.");
  });
  const body = await response.json().catch(() => null);
  const status = response.ok ? body?.status : response.status;
  if (status === 404) throw new LookupError(404, missing);
  if (status === 429) throw new LookupError(429, "Rank lookup limit reached. Try again in a minute.");
  if (status !== 200 || !body?.data)
    throw new LookupError(502, "Rank service unavailable. Your profile hasn't changed.");
  return body.data;
}

export interface Account {
  puuid: string;
  region: string;
  account_level: number;
  name: string;
  tag: string;
  card?: { small?: string };
}
export interface MmrV3 {
  peak?: { tier?: { id: number } };
  account: { puuid: string };
  current: { last_change?: number; tier: { id: number; name: string }; rr: number | null; elo: number | null };
}

export function parseRiotId(input: unknown) {
  const { name, tag } = (input ?? {}) as Record<string, unknown>;
  const gameName = typeof name === "string" ? name.trim() : "";
  const tagLine = typeof tag === "string" ? tag.trim().replace(/^#/, "") : "";
  if (!/^[\p{L}\p{M}\p{N} ]{3,16}$/u.test(gameName) || !/^[\p{L}\p{N}]{3,5}$/u.test(tagLine)) {
    throw new LookupError(400, "Enter a game name (3–16 characters) and tag (3–5 letters or numbers).");
  }
  return { gameName, tagLine };
}

// The party finder is PC-only. Resolve the shard from the account, never from a client-supplied URL.
export async function resolvePlayer({ gameName, tagLine }: ReturnType<typeof parseRiotId>) {
  const id = encodeURIComponent(gameName) + "/" + encodeURIComponent(tagLine);
  const account = await request<Account>("/v1/account/" + id, "Riot ID not found. Check the spelling.");
  const region = typeof account.region === "string" ? account.region.toUpperCase() : "";
  if (!isRegion(region) || !account.puuid || !account.name || !account.tag) {
    throw new LookupError(502, "The account response was incomplete.");
  }
  return { id, region, account };
}

export async function playerMMR({ id, region, account }: Awaited<ReturnType<typeof resolvePlayer>>) {
  const mmr = await request<MmrV3>(
    `/v3/mmr/${region.toLowerCase()}/pc/${id}`,
    "No PC rank data found for this account.",
  );
  const current = mmr.current;
  const rank = RANKS.find((r) => r.tier === current?.tier?.id);
  if (!rank || mmr.account?.puuid !== account.puuid) {
    throw new LookupError(502, "Could not confirm the current PC rank. Try again later.");
  }
  return { rank, current, peak: mmr.peak?.tier?.id ?? null };
}

export async function verifyRank(id: ReturnType<typeof parseRiotId>) {
  const player = await resolvePlayer(id);
  const { account, region } = player;
  const { rank, current } = await playerMMR(player);
  return {
    riotName: account.name,
    riotTag: account.tag,
    puuid: account.puuid,
    region,
    accountLevel: Number.isInteger(account.account_level) ? account.account_level : null,
    playerCardUrl: account.card?.small ?? null,
    rankTier: rank.tier,
    rankName: rank.name,
    rankIconUrl: rank.icon,
    rr: Number.isFinite(current.rr) ? current.rr : null,
    elo: Number.isFinite(current.elo) ? current.elo : null,
    rankVerified: true,
    rankCheckedAt: Date.now(),
  };
}
