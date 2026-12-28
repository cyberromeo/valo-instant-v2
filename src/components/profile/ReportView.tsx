import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Crown,
  Flame,
  History,
  Medal,
  ScanFace,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import { accents, themeStyle } from "@/lib/agent-theme";
import { rankByTier } from "@/lib/ranks";
import { slug } from "@/lib/utils";
import { breakdown, summarize, type MatchLine, type PlayerReport, type PremierTeam } from "@/lib/player-stats";

const formatDate = (date: string) =>
  date && Number.isFinite(Date.parse(date))
    ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    : "—";
const maps: Record<string, string> = {
  ascent: "/crosshairs/bg-ascent.webp",
  bind: "/crosshairs/bg-bind.webp",
  breeze: "/crosshairs/bg-breeze.webp",
  lotus: "/crosshairs/bg-lotus.webp",
  icebox: "/crosshairs/bg-icebox.webp",
  sunset: "/sunset.webp",
  split: "/split.webp",
};
const mapCover = (name: string) => (maps[slug(name)] ? `url(${maps[slug(name)]})` : "none");
const agentKey = (name: string) => (Object.hasOwn(accents, slug(name)) ? slug(name) : null);
function Face({ agent }: { agent: string }) {
  const key = agentKey(agent);
  return key ? (
    <img className="match-avatar" src={`/agents/${key}-icon.webp`} style={themeStyle(key)} alt="" />
  ) : (
    <ScanFace />
  );
}

function Matches({ matches }: { matches: MatchLine[] }) {
  return (
    <div className="match-list">
      {matches.map((m) => {
        const stats = summarize([m]);
        return (
          <details className="match" key={m.id} data-result={m.result}>
            <summary>
              <span className="match-map" style={{ backgroundImage: mapCover(m.map) }} />
              <Face agent={m.agent} />
              <span>
                <b>{m.map}</b>
                <small>{m.agent}</small>
              </span>
              <span className="match-result">
                <b>
                  {m.won} – {m.lost}
                </b>
                <small>{{ W: "Victory", L: "Defeat", D: "Draw" }[m.result]}</small>
              </span>
              <span>
                <b>
                  {m.kills} / {m.deaths} / {m.assists}
                </b>
                <small>K / D / A</small>
              </span>
              <span className="hidden sm:block">
                <b>{stats.acs}</b>
                <small>ACS</small>
              </span>
              <time className="hidden md:block" dateTime={m.date}>
                {formatDate(m.date)}
              </time>
              <ChevronDown size={16} />
            </summary>
            <dl>
              {[
                ["Played", formatDate(m.date)],
                ["K/D", stats.kd],
                ["Headshots", stats.hs],
                ["ADR", stats.adr],
                ["ACS", stats.acs],
                ["Damage", m.damage],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        );
      })}
    </div>
  );
}

function Breakdown({ by, matches }: { by: "agent" | "map"; matches: MatchLine[] }) {
  return (
    <section className="stat-panel">
      <h3>{by === "agent" ? "Agents" : "Maps"}</h3>
      {breakdown(matches, by).map((row) => (
        <div key={row.name} className="stat-row">
          {by === "agent" ? (
            <Face agent={row.name} />
          ) : (
            <span className="map-preview" style={{ backgroundImage: mapCover(row.name) }} />
          )}
          <div className="mr-auto">
            <b>{row.name}</b>
            <small>
              {row.count} {row.count === 1 ? "match" : "matches"}
            </small>
          </div>
          <div>
            <b>{row.kd}</b>
            <small>K/D</small>
          </div>
          <div>
            <b>{row.rate}</b>
            <small>Wins</small>
          </div>
        </div>
      ))}
    </section>
  );
}

function Premier({ team, error }: { team: PremierTeam | null; error?: string }) {
  if (!team) return <p className="stat-panel">{error || "No Premier team found for this player."}</p>;
  return (
    <div className="report-grid">
      <section className="stat-panel team-panel">
        <div className="team-name">
          <Crown size={45} />
          <div>
            <span className="kicker">{team.season}</span>
            <h3>
              {team.name} <span>[{team.tag}]</span>
            </h3>
          </div>
        </div>
        <div className="team-detail">
          {team.conference || "Conference pending"} ·{" "}
          {team.division != null ? "Division " + team.division : "Unplaced"} ·{" "}
          {team.enrolled ? "Enrolled" : "Not enrolled"}
        </div>
        <dl className="metric-grid">
          <div>
            <dt>Premier score</dt>
            <dd>{team.points ?? "—"}</dd>
          </div>
          <div>
            <dt>Matches</dt>
            <dd>
              {team.wins}W {team.losses}L
            </dd>
          </div>
          <div>
            <dt>Rounds</dt>
            <dd>
              {team.roundsWon}W {team.roundsLost}L
            </dd>
          </div>
        </dl>
      </section>
      <section className="stat-panel">
        <h3>Roster · {team.roster.length}</h3>
        {team.roster.map((p, i) => (
          <div className="stat-row" key={i}>
            <Shield size={20} className={p.isPlayer ? "text-val" : "text-fg-3"} />
            <div className="mr-auto min-w-0 break-words">
              <b className={p.isPlayer ? "text-val" : ""}>{p.name}</b>
              <small>{p.role}</small>
            </div>
            {p.joined && <small>Joined {formatDate(p.joined)}</small>}
          </div>
        ))}
        {team.roster.some((p) => !p.name.includes("#")) && (
          <p className="mt-4 text-xs text-fg-3">Names are shown for teammates found in recent matches.</p>
        )}
      </section>
    </div>
  );
}

const sections = [
  { label: "Overview", icon: Activity },
  { label: "Matches", icon: History },
  { label: "Premier", icon: Crown },
] as const;
export function ReportView({ data, demo = false }: { data: PlayerReport; demo?: boolean }) {
  const [tab, setTab] = useState<(typeof sections)[number]["label"]>("Overview");
  const matches = data.matches || [];
  const stats = summarize(matches);
  const favorite = breakdown(matches, "agent")[0]?.name;
  const art = (favorite && agentKey(favorite)) || "clove";
  const current = rankByTier(data.tier ?? 0),
    peak = rankByTier(data.peak ?? 0);
  const team = data.premier;
  const metrics = [
    {
      label: "Win rate",
      value: stats.rate,
      icon: Trophy,
      desc: `${stats.wins}W · ${stats.losses}L` + (stats.draws ? ` · ${stats.draws}D` : ""),
    },
    { label: "K/D", value: stats.kd, icon: Flame, desc: `${stats.kills} kills · ${stats.deaths} deaths` },
    { label: "Headshots", value: stats.hs, icon: Crosshair, desc: "Share of hits" },
    { label: "ACS", value: stats.acs, icon: Medal, desc: "Avg combat score" },
    { label: "ADR", value: stats.adr, icon: Activity, desc: "Damage per round" },
  ];
  return (
    <article className="report" style={themeStyle(art)}>
      <header className="player-banner">
        <div className="player-portrait">
          <img className={`art-${art}`} src={`/agents/${art}.webp`} alt="" />
        </div>
        <div className="player-id">
          <p>
            <span className="checker" />
            {data.region} · PC {data.level != null && " · LVL " + data.level}
          </p>
          <h2>
            {data.name}
            <span>#{data.tag}</span>
          </h2>
          {favorite && (
            <div className="flex items-center gap-2 text-sm font-bold">
              <Face agent={favorite} />
              Most played · {favorite}
            </div>
          )}
        </div>
        <div className="rank-sticker">
          <div>
            <img src={current.icon} alt="" />
            <div>
              <small>Current rank</small>
              <strong>{data.tier == null ? data.issues.rank || "Unavailable" : current.name}</strong>
              {data.rr != null && (
                <p>
                  {data.rr} RR{" "}
                  {data.lastChange != null && (
                    <span className={data.lastChange >= 0 ? "text-teal" : "text-rose-400"}>
                      ({data.lastChange > 0 ? "+" : ""}
                      {data.lastChange})
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          {data.rr != null && data.tier != null && data.tier > 0 && data.tier < 24 && (
            <div className="rr-meter">
              <i style={{ width: Math.max(0, Math.min(100, data.rr)) + "%" }} />
            </div>
          )}
          <div className="peak">
            <img src={peak.icon} alt="" /> Peak · {data.peak == null ? "Unavailable" : peak.name}
          </div>
        </div>
      </header>
      <nav aria-label="Profile sections" className="report-tabs">
        {sections.map(({ label, icon: Icon }) => (
          <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>
            <Icon size={17} />
            {label}
          </button>
        ))}
        <span>{demo ? "Sample data" : "HenrikDev"} · PC</span>
      </nav>
      {tab === "Premier" ? (
        <Premier team={team} error={data.issues.premier} />
      ) : (
        <>
          <div className="report-heading">
            <h3>{tab === "Overview" ? "Competitive" : "Match history"}</h3>
            <span>{matches.length} completed · up to 10 games</span>
          </div>
          {!matches.length ? (
            <p className="stat-panel">{data.issues.matches || "No recent completed competitive matches."}</p>
          ) : (
            <>
              <dl className="metric-grid">
                {metrics.map(({ label, icon: Icon, value, desc }) => (
                  <div key={label}>
                    <dt>
                      <Icon size={16} />
                      {label}
                    </dt>
                    <dd>{value}</dd>
                    <small>{desc}</small>
                  </div>
                ))}
              </dl>
              {tab === "Matches" ? (
                <Matches matches={matches} />
              ) : (
                <div className="report-grid">
                  <div>
                    <div className="report-heading">
                      <h3>Recent matches</h3>
                      <button onClick={() => setTab("Matches")}>
                        All matches <ChevronRight size={14} />
                      </button>
                    </div>
                    <Matches matches={matches.slice(0, 5)} />
                    <section className="stat-panel mt-5">
                      <h3>Hit distribution</h3>
                      <div className="hits">
                        {(["head", "body", "leg"] as const).map((key) => (
                          <i
                            key={key}
                            style={{ width: (stats.hits ? (100 * stats[key]) / stats.hits : 0) + "%" }}
                          />
                        ))}
                      </div>
                      <div className="hit-key">
                        <span>Head · {stats.head}</span>
                        <span>Body · {stats.body}</span>
                        <span>Legs · {stats.leg}</span>
                      </div>
                    </section>
                  </div>
                  <aside>
                    <button className="team-shortcut" onClick={() => setTab("Premier")}>
                      <Users size={24} />
                      <span>
                        <small>Premier</small>
                        <b>
                          {team
                            ? team.name + " · " + team.tag
                            : data.issues.premier
                              ? "Data unavailable"
                              : "No team"}
                        </b>
                      </span>
                      <ArrowUpRight className="ml-auto" />
                    </button>
                    <Breakdown matches={matches} by="agent" />
                    <Breakdown matches={matches} by="map" />
                  </aside>
                </div>
              )}
            </>
          )}
        </>
      )}
    </article>
  );
}
