import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAgents } from "@/lib/valorant-api";
import { AbilityTabs } from "@/components/wiki/AbilityTabs";
import { themeStyle } from "@/lib/agent-theme";
import { Icon } from "@/components/ui/Pic";
import { ArrowLeft, ArrowRight } from "lucide-react";

export async function generateStaticParams() {
  return (await getAgents()).map((a) => ({ slug: a.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = (await getAgents()).find((x) => x.slug === slug);
  return { title: a ? `${a.displayName} · Agents` : "Agent" };
}

export default async function AgentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agents = await getAgents();
  const i = agents.findIndex((a) => a.slug === slug);
  if (i < 0) notFound();
  const a = agents[i];
  const prev = agents[(i - 1 + agents.length) % agents.length];
  const next = agents[(i + 1) % agents.length];
  const mates = agents.filter((x) => x.role?.uuid === a.role?.uuid && x.uuid !== a.uuid);
  return (
    <article className="animate-rise">
      <Link
        href="/wiki/agents"
        className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-fg-2 hover:text-fg"
      >
        <ArrowLeft size={14} /> Agents
      </Link>
      <section className="agent-file">
        <div className="relative z-10 flex flex-col justify-center p-6 md:p-10">
          <p className="kicker mb-3">
            {a.role?.displayName || "Agent"} · {a.developerName}
          </p>
          <h1 className="h1 text-6xl text-val md:text-8xl">{a.displayName}</h1>
          <p className="mt-5 text-sm font-medium leading-relaxed text-fg-2 md:text-base">{a.description}</p>
          {a.role && (
            <div className="mt-6 flex items-center gap-4 border-t border-line pt-5">
              <img src={a.role.displayIcon} alt="" className="h-9 w-9" />
              <div>
                <p className="font-bold">{a.role.displayName}</p>
                <p className="text-xs leading-relaxed text-fg-2">{a.role.description}</p>
              </div>
            </div>
          )}
        </div>
        <div className="agent-art">
          <span aria-hidden>{a.displayName}</span>
          <img src={a.fullPortrait || a.displayIcon} alt={a.displayName} fetchPriority="high" />
        </div>
      </section>

      <section className="mt-6">
        <p className="kicker mb-1">LOADOUT</p>
        <h2 className="h2 mb-4">Abilities</h2>
        <AbilityTabs abilities={a.abilities} />
      </section>

      {mates.length > 0 && (
        <section className="mt-8">
          <p className="kicker mb-1">SAME ROLE</p>
          <h2 className="h2 mb-4">Other {a.role?.displayName}s</h2>
          <ul className="scroll-x">
            {mates.map((m) => (
              <li key={m.uuid} className="shrink-0">
                <Link
                  href={`/wiki/agents/${m.slug}`}
                  style={themeStyle(m.slug)}
                  className="flex w-24 flex-col items-center gap-2 rounded-xl border border-line bg-ink-2 p-2 text-center text-xs font-semibold hover:border-line-2"
                >
                  <Icon src={m.displayIcon} alt="" size={56} className="h-14 w-14 rounded-lg bg-val" />
                  {m.displayName}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm font-semibold">
        <Link href={`/wiki/agents/${prev.slug}`} className="btn-ghost">
          <ArrowLeft size={16} /> {prev.displayName}
        </Link>
        <Link href={`/wiki/agents/${next.slug}`} className="btn-ghost">
          {next.displayName} <ArrowRight size={16} />
        </Link>
      </nav>
    </article>
  );
}
