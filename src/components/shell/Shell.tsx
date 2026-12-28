"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useEffect, useState } from "react";
import {
  BookOpen,
  Crosshair,
  Radio,
  UserRound,
  UsersRound,
  Newspaper,
  ScanFace,
  ChartNoAxesCombined,
} from "lucide-react";
import { SearchButton } from "@/components/wiki/SearchOverlay";
import { useAuth } from "@/contexts/AuthContext";
import { accents, themeStyle } from "@/lib/agent-theme";

export const ThemeContext = createContext<{ agent: string; choose: (slug: string) => void }>({
  agent: "clove",
  choose: () => {},
});
const tabs = [
  { href: "/", label: "Party Finder", icon: UsersRound },
  { href: "/profile", label: "Profile", icon: ChartNoAxesCombined },
  { href: "/wiki/agents", label: "Agents", icon: ScanFace },
  { href: "/wiki", label: "Wiki", icon: BookOpen },
  { href: "/crosshairs", label: "Crosshairs", icon: Crosshair },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/status", label: "Status", icon: Radio },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user, profile } = useAuth();
  const [agent, setAgent] = useState("clove");
  useEffect(() => {
    try {
      const stored = localStorage.getItem("agent-theme");
      if (stored && Object.hasOwn(accents, stored)) setAgent(stored);
    } catch {}
  }, []);
  const choose = (slug: string) => {
    setAgent(slug);
    try {
      localStorage.setItem("agent-theme", slug);
    } catch {}
  };
  const party = path === "/" || path === "/party";
  const theme = path.startsWith("/wiki/agents/") ? path.split("/")[3] : agent;
  const nav = tabs.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={
        (
          href === "/"
            ? party || path.startsWith("/party/")
            : href === "/wiki"
              ? path.startsWith(href) && !path.startsWith("/wiki/agents")
              : path.startsWith(href)
        )
          ? "page"
          : undefined
      }
    >
      <Icon size={18} strokeWidth={2.5} />
      {label}
    </Link>
  ));
  return (
    <ThemeContext.Provider value={{ agent, choose }}>
      <div className="flex min-h-dvh flex-col" style={themeStyle(theme)}>
        <header className="mast">
          <div className="frame flex items-center justify-between gap-3">
            <Link href="/" className="wordmark" aria-label="Valo Instant">
              <svg viewBox="0 0 48 40" fill="currentColor" aria-hidden>
                <path d="M0 2h12l6 19L32 2h13L18 38h-6zm31 23L48 2 35 38H21z" />
              </svg>
              <span>
                VALO<span className="text-val">INSTANT</span>
              </span>
            </Link>
            <nav className="desktop-tabs" aria-label="Primary">
              {nav}
            </nav>
            <div className="flex items-center gap-3">
              <SearchButton />
              <Link href="/profile" className="account-link">
                {profile?.playerCardUrl || user?.photoURL ? (
                  <img
                    src={profile?.playerCardUrl || user?.photoURL || ""}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <UserRound size={17} strokeWidth={2.6} />
                )}
                <span className="max-w-[106px] truncate">
                  {profile?.riotName || (user ? profile?.displayName || "Agent" : "Sign in")}
                </span>
              </Link>
            </div>
          </div>
        </header>
        <main className={party || path === "/wiki/agents" ? "flex-1" : "frame flex-1 py-7 md:py-11"}>
          {children}
        </main>
        <footer className="site-foot frame">
          <div className="flex flex-wrap items-center gap-5 font-bold text-fg-2">
            <Link href="/">VALO INSTANT</Link>
            <Link href="/party/how-to">How to play</Link>
            <Link href="/wiki/trainer">Aim trainer</Link>
            <Link href="/wiki/ranks">Ranks</Link>
            <Link href="/profile">Profile</Link>
          </div>
          <p className="mt-4">
            By SRIHARI · Game data from valorant-api.com · Not affiliated with Riot Games. VALORANT and all related
            assets are trademarks of Riot Games, Inc.
          </p>
        </footer>
        <nav aria-label="Mobile" className="mobile-tabs">
          {nav}
        </nav>
      </div>
    </ThemeContext.Provider>
  );
}
