"use client";
import Link from "next/link";
import { useContext, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronRight, Palette, Search, Target } from "lucide-react";
import { ThemeContext } from "@/components/shell/Shell";
import { accents, themeStyle } from "@/lib/agent-theme";

type A = {
  slug: string;
  name: string;
  role: string;
  roleIcon: string;
  icon: string;
  portrait: string;
  abilities: string[];
};
const order = Object.keys(accents);

export function AgentGrid({ agents, roles }: { agents: A[]; roles: string[] }) {
  const { agent, choose } = useContext(ThemeContext);
  const [role, setRole] = useState("All");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const query = q.trim().toLowerCase();
  const list = agents
    .filter(
      (a) =>
        (role === "All" || a.role === role) &&
        [a.name, ...a.abilities].some((value) => value.toLowerCase().includes(query)),
    )
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  const current =
    list.find((a) => a.slug === (selected || agent)) ||
    list[0] ||
    agents.find((a) => a.slug === selected) ||
    agents[0];
  const active = current.slug === agent;
  return (
    <div className="agent-select" style={themeStyle(current.slug)}>
      <div className="frame">
        <header>
          <Link className="return-wiki" href="/wiki" aria-label="Back to Wiki">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="h2">
            Agents <span>{String(list.length).padStart(2, "0")}</span>
          </h1>
          <div className="select-tools">
            <label>
              <Search size={17} />
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  scroll.current?.scrollTo(0, 0);
                }}
                placeholder="Agent or ability"
                aria-label="Search agents"
              />
            </label>
            <label>
              <Target size={17} />
              <select
                aria-label="Filter by role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  scroll.current?.scrollTo(0, 0);
                }}
              >
                <option value="All">All roles</option>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
        </header>
        <div className="selection-body">
          <section className="showcase" aria-label="Selected agent">
            <div className="stage-ring" aria-hidden>
              <img alt="" src={current.roleIcon} />
            </div>
            <div className="stage-type" aria-hidden>
              {current.name}
            </div>
            <div className="stage-hero" key={current.slug}>
              <img src={current.portrait} fetchPriority="high" alt="" />
            </div>
            <div className="agent-caption">
              <div className="agent-role">
                <img src={current.roleIcon} alt="" />
                {current.role}
              </div>
              <h2 aria-live="polite">{current.name}</h2>
              <div className="agent-buttons">
                <Link href={`/wiki/agents/${current.slug}`}>
                  Abilities <ChevronRight size={18} strokeWidth={3} />
                </Link>
                <button aria-pressed={active} onClick={() => choose(current.slug)}>
                  {active ? <Check size={17} /> : <Palette size={17} />}
                  {active ? "Theme active" : "Use theme"}
                </button>
              </div>
            </div>
          </section>
          <div className="portrait-list" ref={scroll}>
            {list.length === 0 ? (
              <div className="p-10 text-center text-sm font-bold">
                No matching agents.
                <button
                  className="btn-ghost mt-4 block mx-auto"
                  onClick={() => {
                    setQ("");
                    setRole("All");
                  }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <ul aria-label="Choose agent">
                {list.map((a) => (
                  <li key={a.slug}>
                    <button
                      style={themeStyle(a.slug)}
                      aria-pressed={a.slug === current.slug}
                      aria-label={a.name}
                      onClick={() => setSelected(a.slug)}
                    >
                      <img className="roster-face" src={a.icon} alt="" />
                      <span>
                        <img alt="" src={a.roleIcon} />
                        {a.name}
                      </span>
                      {a.slug === current.slug && (
                        <b>
                          <Check size={16} strokeWidth={4} />
                        </b>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="stage-edge" aria-hidden>
            <span className="checker" />
            Select
            <span className="checker" />
          </div>
        </div>
      </div>
    </div>
  );
}
