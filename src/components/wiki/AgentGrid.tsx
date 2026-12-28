"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { themeStyle } from "@/lib/agent-theme";
import { cn } from "@/lib/utils";

type A = { slug: string; name: string; role: string; icon: string; abilities: string[] };

export function AgentGrid({ agents, roles }: { agents: A[]; roles: string[] }) {
  const [role, setRole] = useState("All");
  const [q, setQ] = useState("");
  const list = useMemo(
    () =>
      agents.filter(
        (a) =>
          (role === "All" || a.role === role) &&
          (!q ||
            a.name.toLowerCase().includes(q.toLowerCase()) ||
            a.abilities.some((x) => x.toLowerCase().includes(q.toLowerCase()))),
      ),
    [agents, role, q],
  );
  return (
    <>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="scroll-x sm:mx-0 sm:px-0">
          {["All", ...roles].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={cn("chip", role === r && "chip-on")}
            >
              {r}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search agents or abilities"
          className="input lg:ml-auto lg:max-w-xs"
          aria-label="Search agents"
        />
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {list.map((a) => (
          <li key={a.slug}>
            <Link href={`/wiki/agents/${a.slug}`} className="card agent-tile group" style={themeStyle(a.slug)}>
              <span className="checker" aria-hidden />
              <img src={a.icon} alt="" loading="lazy" className="w-full transition group-hover:scale-110" />
              <div className="relative bg-ink-2 p-4">
                <p className="h2 text-val">{a.name}</p>
                <p className="mt-1 text-xs font-semibold text-fg-2">{a.role}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="py-10 text-center text-sm text-fg-3">No agent matches that.</p>}
    </>
  );
}
