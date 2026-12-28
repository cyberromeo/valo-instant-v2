"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, CircleHelp, Globe2, LayoutGrid, Plus, SlidersHorizontal, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { lobbies as lobbyDb } from "@/lib/db";
import { VALORANT_REGIONS, REGION_KEYS, isRegion, type RegionKey } from "@/lib/constants";
import { RANKED_ONLY } from "@/lib/ranks";
import { LOBBY_TTL_MS, type Lobby, type Mode } from "@/types/lobby";
import { cn } from "@/lib/utils";
import { HomeHero } from "../shell/HomeHero";
import { LobbyCard } from "./LobbyCard";
import { CreateLobbyModal } from "./CreateLobbyModal";
import { SignInPanel } from "./SignInPanel";
import { demoLobbies } from "./demo";
import type { AgentLite, RoleLite } from "./types";

import { filterModes, modeIcons } from "./modes";

export function PartyDashboard({ agents, roles }: { agents: AgentLite[]; roles: RoleLite[] }) {
  const { user, profile, ready } = useAuth();
  const [region, setRegion] = useState<RegionKey>("AP");
  const [mode, setMode] = useState<Mode | "all">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [server, setServer] = useState("");
  const [mic, setMic] = useState(false);
  const [minRank, setMinRank] = useState(0);
  const [agent, setAgent] = useState("");
  const [rows, setRows] = useState<Lobby[] | null>(null);
  const [samples, setSamples] = useState<Lobby[]>([]);
  const [err, setErr] = useState("");
  const [create, setCreate] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [toast, say] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (profile?.region && isRegion(profile.region)) {
      setRegion(profile.region);
      setServer("");
    }
  }, [profile?.region]);
  useEffect(() => {
    if (!ready) setSamples(REGION_KEYS.flatMap((r) => demoLobbies(r, agents)));
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, [ready, agents]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => say(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!ready) return;
    setRows(null);
    setErr("");
    return lobbyDb.subscribe(region, setRows, (e) => {
      setErr(e.message);
      setRows([]);
    });
  }, [region, ready]);

  const uid = ready ? user?.uid : "local";
  const parties = (ready ? (rows ?? []) : samples).filter((l) => l.region === region && l.expiresAt > now);
  const mine = uid && parties.find((l) => l.memberIds.includes(uid));
  const filtered = parties.filter(
    (l) =>
      (l.status === "open" || l === mine) &&
      (mode === "all" || l.mode === mode) &&
      (!server || l.server === server) &&
      (!mic || l.micRequired) &&
      l.minRank >= minRank &&
      (!agent ||
        l.slots.some(
          (s) => s.status === "open" && s.restriction?.type === "agent" && s.restriction.value === agent,
        )),
  );
  const activeFilters = [server, mic, minRank > 0, agent].filter(Boolean).length;
  const reset = () => {
    setServer("");
    setMic(false);
    setMinRank(0);
    setAgent("");
    setMode("all");
  };
  const onCreate = () => {
    if (ready && !user) return setSignIn(true);
    if (mine) return say("Leave your current party first.");
    setCreate(true);
  };
  const publish = async (data: Parameters<typeof lobbyDb.create>[0]) => {
    if (ready) await lobbyDb.create(data);
    else {
      const createdAt = Date.now();
      setSamples((list) => [
        {
          ...data,
          id: "local-" + createdAt,
          memberIds: ["local"],
          memberCount: 1,
          status: "open",
          createdAt,
          expiresAt: createdAt + LOBBY_TTL_MS,
        },
        ...list,
      ]);
    }
    setCreate(false);
    reset();
    setRegion(data.region as RegionKey);
    setMode(data.mode);
    say(ready ? "Your party is live." : "Demo party created locally.");
    document.getElementById("parties")?.scrollIntoView();
  };
  const changeDemo = (l: Lobby, index: number | "leave" | "close") => {
    setSamples((list) =>
      list.flatMap((row) => {
        if (row !== l) return [row];
        if (index === "close") return [];
        const slots = l.slots.map((s) => {
          if (index === "leave" && s.userId === "local")
            return { ...s, status: "open" as const, userId: null, userName: null };
          if (index === s.index) return { ...s, status: "filled" as const, userId: "local", userName: "You" };
          return s;
        });
        const memberIds = slots.flatMap((s) => (s.userId ? [s.userId] : []));
        return [{ ...l, slots, memberIds, memberCount: memberIds.length }];
      }),
    );
    say(
      index === "close"
        ? "Demo party closed."
        : index === "leave"
          ? "Left demo party."
          : "Joined locally. Demo codes cannot be used in game.",
    );
  };

  return (
    <>
      <HomeHero agents={agents} onCreate={onCreate} />
      <section className="frame party-board" id="parties">
        <div className="board-head">
          <h2 className="h2">Open parties</h2>
          <span className="party-count">{filtered.length}</span>
          {!ready && <span className="demo-label">Demo</span>}
          <Link href="/party/how-to" className="ml-1 text-fg-3 hover:text-fg" aria-label="How to use party finder">
            <CircleHelp size={17} />
          </Link>
          <div className="board-tools">
            <label className="chip relative">
              <Globe2 size={16} />
              {VALORANT_REGIONS[region].name}
              <ChevronDown size={15} />
              <select
                className="absolute inset-0 w-full cursor-pointer opacity-0"
                aria-label="Region"
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value as RegionKey);
                  setServer("");
                }}
              >
                {REGION_KEYS.map((r) => (
                  <option key={r} value={r}>
                    {VALORANT_REGIONS[r].name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((s) => !s)}
              className={cn("chip", (showFilters || activeFilters > 0) && "chip-on")}
            >
              <SlidersHorizontal size={16} />
              Filters{activeFilters ? ` (${activeFilters})` : ""}
            </button>
          </div>
        </div>
        <div className="scroll-x mode-list" aria-label="Game mode">
          <button
            type="button"
            onClick={() => setMode("all")}
            aria-pressed={mode === "all"}
            className={cn("chip", mode === "all" && "chip-on")}
          >
            <LayoutGrid size={15} />
            All modes
          </button>
          {filterModes.map((m) => {
            const Icon = modeIcons[m.id];
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className={cn("chip", mode === m.id && "chip-on")}
              >
                <Icon size={15} />
                {m.label}
              </button>
            );
          })}
        </div>
        {showFilters && (
          <div className="card mb-6 grid items-end gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <label>
              <span className="label">Server</span>
              <select value={server} onChange={(e) => setServer(e.target.value)} className="input">
                <option value="">Any server</option>
                {VALORANT_REGIONS[region].servers.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Minimum rank</span>
              <select value={minRank} onChange={(e) => setMinRank(Number(e.target.value))} className="input">
                <option value={0}>Any rank</option>
                {RANKED_ONLY.map((r) => (
                  <option key={r.tier} value={r.tier}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Requested agent</span>
              <select value={agent} onChange={(e) => setAgent(e.target.value)} className="input">
                <option value="">Any agent</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 py-3 text-sm">
              <input
                type="checkbox"
                checked={mic}
                onChange={(e) => setMic(e.target.checked)}
                className="h-5 w-5 accent-val"
              />{" "}
              Mic required
            </label>
            <button onClick={reset} className="btn-ghost">
              <X size={16} />
              Clear filters
            </button>
          </div>
        )}
        {err ? (
          <p className="card p-5">Live updates stopped. {err}</p>
        ) : ready && rows === null ? (
          <p role="status" className="card p-5">
            Loading parties…
          </p>
        ) : filtered.length === 0 ? (
          <div className="card empty-queue">
            <div className="queue-art" aria-hidden>
              <span>5V5</span>
              <img alt="" src="/agents/jett.webp" />
              <img alt="" src="/agents/raze.webp" />
            </div>
            <div className="relative flex flex-col items-start gap-4">
              <span className="kicker">{VALORANT_REGIONS[region].name}</span>
              <p className="h2">
                {activeFilters || mode !== "all" ? "No matching parties" : "Start the first party"}
              </p>
              <p className="text-sm text-fg-2">Try another region or mode, or start your own party.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button className="btn-ghost" onClick={reset}>
                  Clear filters
                </button>
                <button onClick={onCreate} className="btn-primary">
                  <Plus size={16} />
                  Create party
                </button>
              </div>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 min-[1150px]:grid-cols-3">
            {filtered.map((l) => (
              <li key={l.id}>
                <LobbyCard
                  lobby={l}
                  agents={agents}
                  onNeedSignIn={() => setSignIn(true)}
                  say={say}
                  inParty={!!mine}
                  changeDemo={changeDemo}
                />
              </li>
            ))}
          </ul>
        )}
        {!ready && (
          <p className="mt-6 text-center text-xs text-fg-3">
            Demo parties are local examples. Connect Firebase to play with other people.
          </p>
        )}
      </section>
      {create && (
        <CreateLobbyModal
          agents={agents}
          roles={roles}
          region={region}
          onClose={() => setCreate(false)}
          onCreate={publish}
        />
      )}
      {signIn && <SignInPanel onClose={() => setSignIn(false)} />}
      {toast && !create && !signIn && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-50 mx-auto w-max max-w-[90vw] rounded-full bg-fg px-5 py-3 text-sm font-bold text-ink shadow-card lg:bottom-8"
        >
          {toast}
        </div>
      )}
    </>
  );
}
