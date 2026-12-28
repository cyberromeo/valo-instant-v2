import "server-only";
import { LookupError, parseRiotId, playerMMR, request, resolvePlayer } from "./henrik";
import { outcome, type MatchLine, type PlayerReport, type PremierTeam } from "./player-stats";

interface MatchV4 {
  metadata: { match_id: string; map: { name: string }; started_at: string; is_completed: boolean };
  players: {
    puuid: string;
    name: string;
    tag: string;
    team_id: string;
    agent: { name: string };
    stats: {
      kills: number;
      deaths: number;
      assists: number;
      score: number;
      damage: { dealt: number };
      headshots: number;
      bodyshots: number;
      legshots: number;
    };
  }[];
  teams: { team_id: string; won: boolean; rounds: { won: number; lost: number } }[];
}
interface PremierV2 {
  name: string;
  tag: string;
  member: { puuid: string; role: { name: string }; joined_at: string }[];
  current_season: {
    name: string | null;
    enrolled: boolean;
    placement: { points: number; division: number; conference: string };
    stats: { wins: number; losses: number; rounds: { won: number; lost: number } };
  };
}

export function matchLines(results: MatchV4[], puuid: string): MatchLine[] {
  return results
    .flatMap((m) => {
      const p = m?.players?.find((x) => x.puuid === puuid);
      if (!p || !m.metadata?.is_completed) return [];
      const team = m.teams?.find((t) => t.team_id === p.team_id);
      if (!team?.rounds || !p.stats || !p.agent?.name || !m.metadata.map?.name) return [];
      const { won, lost } = team.rounds;
      const { kills, deaths, assists, score, headshots: head, bodyshots: body, legshots: leg, damage } = p.stats;
      if (
        ![won, lost, kills, deaths, assists, score, head, body, leg, damage?.dealt].every(Number.isFinite) ||
        won + lost === 0
      )
        return [];
      const result = team.won ? "W" : m.teams.some((t) => t.won) ? "L" : outcome(won, lost);
      return [
        {
          id: m.metadata.match_id,
          map: m.metadata.map.name,
          date: m.metadata.started_at,
          agent: p.agent.name,
          won,
          lost,
          result,
          kills,
          deaths,
          assists,
          score,
          damage: damage.dealt,
          head,
          body,
          leg,
        },
      ];
    })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function teamInfo(team: PremierV2, history: MatchV4[], puuid: string, name: string): PremierTeam {
  const season = team.current_season;
  const { placement, stats } = season;
  const names = new Map(
    history.flatMap((m) => m.players || []).map((p) => [p.puuid, p.name && p.tag ? p.name + "#" + p.tag : ""]),
  );
  names.set(puuid, name);
  // The roster API only supplies UUIDs. Resolve names already seen in matches without additional API calls.
  const roster = team.member.map((m, i) => ({
    name: names.get(m.puuid) || `Member ${i + 1}`,
    role: m.role.name,
    joined: m.joined_at,
    isPlayer: m.puuid === puuid,
  }));
  return {
    name: team.name,
    tag: team.tag,
    season: season.name || "Current stage",
    enrolled: season.enrolled,
    conference: placement.conference,
    division: placement.division,
    points: placement.points,
    wins: stats.wins,
    losses: stats.losses,
    roundsWon: stats.rounds.won,
    roundsLost: stats.rounds.lost,
    roster,
  };
}

export async function playerReport(id: ReturnType<typeof parseRiotId>): Promise<PlayerReport> {
  const player = await resolvePlayer(id);
  const { account, region } = player;
  const shard = region.toLowerCase(),
    uid = encodeURIComponent(account.puuid);
  const issues: PlayerReport["issues"] = {};
  const [rank, history, team] = await Promise.all([
    playerMMR(player).catch(() => {
      issues.rank = "Rank unavailable";
      return null;
    }),
    request<MatchV4[]>(`/v4/by-puuid/matches/${shard}/pc/${uid}?mode=competitive&size=10`, "No matches").catch(
      (error) => {
        if (error instanceof LookupError && error.status === 404) return [];
        issues.matches = "Match history unavailable. Try refreshing later.";
        return null;
      },
    ),
    request<PremierV2>(`/v2/premier/players/${shard}/${uid}`, "No Premier team").catch((error) => {
      if (!(error instanceof LookupError && error.status === 404))
        issues.premier = "Premier data unavailable. Try refreshing later.";
      return null;
    }),
  ]);
  let matches = null,
    premier = null;
  try {
    if (history) matches = matchLines(history, account.puuid);
  } catch {
    issues.matches = "Match history could not be read.";
  }
  try {
    if (team)
      premier = teamInfo(
        team,
        Array.isArray(history) ? history : [],
        account.puuid,
        account.name + "#" + account.tag,
      );
  } catch {
    issues.premier = "Premier roster could not be read.";
  }
  return {
    name: account.name,
    tag: account.tag,
    region,
    card: account.card?.small ?? null,
    level: account.account_level ?? null,
    tier: rank?.rank.tier ?? null,
    rr: rank?.current.rr ?? null,
    peak: rank?.peak ?? null,
    lastChange: rank?.current.last_change ?? null,
    matches,
    premier,
    issues,
  };
}
