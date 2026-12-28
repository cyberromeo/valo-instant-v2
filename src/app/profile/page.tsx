import type { Metadata } from "next";
import { PlayerProfile } from "@/components/profile/PlayerProfile";
import { henrikConfigured } from "@/lib/henrik";
import { rankSavingConfigured } from "@/lib/rank-auth";
import "./profile.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Player profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ player?: string }> }) {
  const { player } = await searchParams;
  const initial = typeof player === "string" ? player.slice(0, 32) : "";
  return (
    <PlayerProfile
      key={initial}
      initial={initial}
      savingConfigured={rankSavingConfigured()}
      lookupAvailable={henrikConfigured()}
    />
  );
}
