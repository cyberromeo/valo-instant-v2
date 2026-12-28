import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Badge,
  Calendar,
  Coins,
  Crosshair,
  Gamepad2,
  IdCard,
  Layers,
  Package,
  Paintbrush,
  Target,
  Tags,
} from "lucide-react";
import { PageHead } from "@/components/ui/PageHead";
import { getAgents, getMaps, getVersion, getWeapons } from "@/lib/valorant-api";
import { num } from "@/lib/utils";

export const metadata: Metadata = { title: "Wiki" };
const extras = [
  ["Player cards", "cards", IdCard],
  ["Gun buddies", "buddies", Badge],
  ["Sprays", "sprays", Paintbrush],
  ["Titles", "titles", Tags],
  ["Bundles", "bundles", Package],
  ["Seasons", "seasons", Calendar],
  ["Game modes", "modes", Gamepad2],
  ["Currency", "currency", Coins],
  ["Level borders", "borders", Layers],
] as const;

export default async function WikiHome() {
  const [agents, weapons, maps, version] = await Promise.all([getAgents(), getWeapons(), getMaps(), getVersion()]);
  const skins = weapons.reduce((n, w) => n + w.skins.length, 0);
  const tiles = [
    {
      path: "agents",
      title: "Agents",
      sub: `${agents.length} agents`,
      img: "/agents/jett.webp",
      color: "#80deff",
    },
    {
      path: "weapons",
      title: "Arsenal",
      sub: `${weapons.length} weapons`,
      img: weapons.find((w) => w.displayName === "Vandal")?.displayIcon,
      color: "#c59bff",
    },
    {
      path: "maps",
      title: "Maps",
      sub: `${maps.length} maps`,
      img: "/crosshairs/bg-ascent.webp",
      color: "#ffae83",
    },
    { path: "ranks", title: "Ranks", sub: "Iron to Radiant", img: "/ranks/27.png", color: "#ffda71" },
  ];
  return (
    <>
      <PageHead
        kicker={`PATCH ${version.version.split(".").slice(0, 2).join(".")} · ${num(skins)} SKINS`}
        title="Valorant Wiki"
        right={
          <Link href="/wiki/trainer" className="btn-primary">
            <Target size={18} />
            Aim trainer
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.path}
            href={`/wiki/${t.path}`}
            className={`card wiki-tile tile-${t.path}`}
            style={{ backgroundColor: t.color }}
          >
            <img src={t.img} alt="" />
            <div>
              <p className="h2">{t.title}</p>
              <span className="text-xs font-bold">{t.sub}</span>
            </div>
            <ArrowUpRight strokeWidth={3} />
          </Link>
        ))}
      </div>
      <h2 className="h2 mb-5 mt-10">Collection &amp; tools</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {extras.map(([label, path, Icon]) => (
          <Link key={path} href={`/wiki/collection/${path}`} className="card wiki-link">
            <Icon />
            {label}
            <ArrowUpRight />
          </Link>
        ))}
        <Link href="/crosshairs" className="card wiki-link">
          <Crosshair />
          Crosshairs
          <ArrowUpRight />
        </Link>
        <Link href="/crosshairs/build" className="card wiki-link">
          <Layers />
          Crosshair builder
          <ArrowUpRight />
        </Link>
        <Link href="/wiki/trainer" className="card wiki-link">
          <Target />
          Aim trainer
          <ArrowUpRight />
        </Link>
      </div>
    </>
  );
}
