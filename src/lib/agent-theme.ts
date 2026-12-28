import type { CSSProperties } from "react";

// Bright enough to use behind black type, even for agents with dark in-game palettes.
export const accents: Record<string, string> = {
  clove: "#ff4998",
  jett: "#80deff",
  phoenix: "#ff8a4e",
  sage: "#68ebc4",
  reyna: "#ea80ff",
  gekko: "#b5eb4c",
  neon: "#6eabff",
  raze: "#ff9c38",
  omen: "#a69aff",
  killjoy: "#ffe345",
  viper: "#65df71",
  yoru: "#769cff",
  astra: "#c891ff",
  breach: "#ff9862",
  brimstone: "#ff8151",
  chamber: "#efc27c",
  cypher: "#afdae8",
  deadlock: "#bbcdff",
  fade: "#91a7d6",
  harbor: "#4bd8cb",
  hush: "#ff83bd",
  iso: "#9e91ff",
  "kay-o": "#6ae5f5",
  miks: "#cb9aff",
  skye: "#99e58d",
  sova: "#8dc5ff",
  tejo: "#f7a454",
  veto: "#5de0ea",
  vyse: "#c099f6",
  waylay: "#ffe980",
};

export function themeStyle(slug: string): CSSProperties {
  const hex = Object.hasOwn(accents, slug) ? accents[slug] : accents.clove;
  return {
    "--accent": hex
      .slice(1)
      .match(/../g)!
      .map((s) => parseInt(s, 16))
      .join(" "),
  } as CSSProperties;
}
