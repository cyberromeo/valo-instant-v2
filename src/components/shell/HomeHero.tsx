"use client";
import { useContext, useRef } from "react";
import { ArrowDown, ChevronLeft, ChevronRight, Plus, X, LayoutGrid } from "lucide-react";
import { SquadMark, InkFlare, Sparks } from "./PosterInk";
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

  const [left, right] = ["jett", "phoenix", "neon"].filter((a) => a !== agent);
  const page = Math.floor(order.indexOf(agent) / 5) * 5;
  return (
    <section className="poster">
      <div className="city" aria-hidden />
      <div className="frame">
        <div className="poster-graphics" aria-hidden>
          <span className="sunburst" />
          <InkFlare />
          <div className="lineup">
            <img className="wing wing-left" src={`/agents/${left}.webp`} alt="" />
            <img className="wing wing-right" src={`/agents/${right}.webp`} alt="" />
          </div>
          <div key={agent} className="headliner">
            <img className={`poster-art art-${agent}`} src={`/agents/${agent}.webp`} alt="" fetchPriority="high" />
          </div>
          <Sparks />
        </div>
        <div className="poster-copy">
          <div className="poster-label">
            <span className="checker" />
            Valorant LFG
          </div>
          <h1>
            Find your<span className="sr-only"> squad!</span>
            <SquadMark />
          </h1>
          <div className="poster-actions">
            <button type="button" onClick={onCreate}>
              <Plus size={22} strokeWidth={3.2} />
              Create party
            </button>
            <a href="#parties">
              Browse parties <ArrowDown size={18} strokeWidth={3} />
            </a>
          </div>
        </div>
        <div className="agent-switcher" aria-label="Agent themes">
          <button aria-label="Previous agent theme" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          {order.slice(page, page + 5).map((key) => (
            <button
              className="portrait-key"
              key={key}
              style={themeStyle(key)}
              title={agents.find((a) => slug(a.name) === key)?.name}
              aria-pressed={agent === key}
              aria-label={`Use ${key} theme`}
              onClick={() => choose(key)}
            >
              <img alt="" src={`/agents/${key}-icon.webp`} />
            </button>
          ))}
          <button
            className="theme-picker"
            aria-label={`Choose agent theme, current agent ${current.name}`}
            onClick={() => dialog.current?.showModal()}
          >
            <LayoutGrid size={19} />
            <span className="sr-only" aria-live="polite">
              {current.name}
            </span>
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
