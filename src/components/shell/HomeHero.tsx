"use client";
import { useContext, useRef } from "react";
import { ArrowDown, ChevronLeft, ChevronRight, Plus, X, LayoutGrid } from "lucide-react";
import { ThemeContext } from "./Shell";
import { accents, themeStyle } from "@/lib/agent-theme";
import { slug } from "@/lib/utils";
import type { AgentLite } from "../party/types";

const order = Object.keys(accents);

export function HomeHero({ agents, onCreate }: { agents: AgentLite[]; onCreate: () => void }) {
  const { agent, choose } = useContext(ThemeContext);
  const current = agents.find((a) => slug(a.name) === agent)!;
  const dialog = useRef<HTMLDialogElement>(null);
  const move = (n: number) => choose(order[(order.indexOf(agent) + n + order.length) % order.length]);

  return (
    <section className="poster">
      <div className="frame">
        <div className="poster-graphics" aria-hidden>
          <div className="nameprint" style={{ fontSize: `${Math.min(1, 5.5 / current.name.length) * 100}em` }}>
            {current.name}
          </div>
          <span className="streaks" />
          <span className="speed-check" />
          <img
            key={agent}
            className={`poster-art art-${agent}`}
            src={`/agents/${agent}.webp`}
            alt=""
            fetchPriority="high"
          />
          <svg className="sparkles" viewBox="0 0 130 150" fill="currentColor">
            <path d="M58 14Q49 73 92 81Q46 81 27 143Q36 87 0 79Q39 77 58 14Z" />
            <path d="M113 0Q106 37 130 39Q102 42 95 76Q99 42 76 39Q98 35 113 0Z" />
          </svg>
        </div>
        <div className="poster-copy">
          <div className="poster-label">
            <span className="checker" />
            Valorant LFG
          </div>
          <h1>
            Find your
            <br />
            <span>
              Squad<span className="bang">!</span>
            </span>
          </h1>
          <div className="poster-actions">
            <button type="button" onClick={onCreate}>
              <Plus size={21} strokeWidth={3.2} />
              Create party
            </button>
            <a href="#parties">
              Browse parties <ArrowDown size={18} strokeWidth={3} />
            </a>
          </div>
        </div>
        <div className="agent-switcher">
          <button aria-label="Previous agent theme" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button
            className="theme-picker"
            aria-label={`Choose agent theme, current agent ${current.name}`}
            onClick={() => dialog.current?.showModal()}
          >
            <img src={current.roleIcon} alt="" />
            <span aria-live="polite">{current.name}</span>
            <LayoutGrid size={15} />
          </button>
          <button aria-label="Next agent theme" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <dialog
        className="theme-dialog"
        ref={dialog}
        aria-labelledby="picker-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="picker-title" className="h2">
              Choose agent theme
            </h2>
            <button aria-label="Close" className="btn-ghost p-2" onClick={() => dialog.current?.close()}>
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {agents.map((a) => (
              <button
                key={a.id}
                style={themeStyle(slug(a.name))}
                aria-pressed={current.id === a.id}
                className="overflow-hidden rounded-xl bg-ink-3 text-xs font-bold hover:ring-2 hover:ring-val aria-pressed:ring-2 aria-pressed:ring-white"
                onClick={() => {
                  choose(slug(a.name));
                  dialog.current?.close();
                }}
              >
                <img className="aspect-square w-full bg-val" src={a.icon} alt="" />
                <span className="block py-1.5">{a.name}</span>
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </section>
  );
}
