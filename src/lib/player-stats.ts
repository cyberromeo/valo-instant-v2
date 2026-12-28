export interface MatchLine {
  id: string;
  map: string;
  agent: string;
  date: string;
  won: number;
  lost: number;
  result: "W" | "L" | "D";
  kills: number;
  deaths: number;
  assists: number;
  score: number;
  damage: number;
  head: number;
  body: number;
  leg: number;
}

export interface PremierTeam {
  name: string;
  tag: string;
  conference: string;
  division: number;
  points: number;
  season: string;
  enrolled: boolean;
  wins: number;
  losses: number;
  roundsWon: number;
  roundsLost: number;
  roster: { name: string; role: string; joined: string; isPlayer: boolean }[];
}

export interface PlayerReport {
  name: string;
  tag: string;
  region: string;
  level: number | null;
  card: string | null;
  tier: number | null;
  rr: number | null;
  peak: number | null;
  lastChange: number | null;
  matches: MatchLine[] | null;
  premier: PremierTeam | null;
  issues: { rank?: string; matches?: string; premier?: string };
}

export const outcome = (won: number, lost: number) =>
  won === lost ? ("D" as const) : won > lost ? ("W" as const) : ("L" as const);

export function summarize(matches: MatchLine[]) {
  const sum = (
    key: "kills" | "deaths" | "assists" | "score" | "damage" | "head" | "body" | "leg" | "won" | "lost",
  ) => matches.reduce((n, m) => n + m[key], 0);
  const kills = sum("kills"),
    deaths = sum("deaths"),
    assists = sum("assists"),
    rounds = sum("won") + sum("lost");
  const hits = sum("head") + sum("body") + sum("leg");
  const wins = matches.filter((m) => m.result === "W").length,
    losses = matches.filter((m) => m.result === "L").length;
  return {
    kills,
    deaths,
    assists,
    wins,
    losses,
    draws: matches.length - wins - losses,
    kd: deaths ? (kills / deaths).toFixed(2) : "—",
    rate: matches.length ? Math.round((100 * wins) / matches.length) + "%" : "—",
    acs: rounds ? Math.round(sum("score") / rounds) : "—",
    adr: rounds ? Math.round(sum("damage") / rounds) : "—",
    hs: hits ? Math.round((100 * sum("head")) / hits) + "%" : "—",
    head: sum("head"),
    body: sum("body"),
    leg: sum("leg"),
    hits,
  };
}

export function breakdown(matches: MatchLine[], by: "map" | "agent") {
  return [...new Set(matches.map((m) => m[by]))]
    .map((name) => {
      const rows = matches.filter((m) => m[by] === name);
      return { name, count: rows.length, ...summarize(rows) };
    })
    .sort((a, b) => b.count - a.count || b.wins - a.wins);
}
