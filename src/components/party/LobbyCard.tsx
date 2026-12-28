"use client";
import Link from "next/link";
import { useState } from "react";
import {
  BadgeCheck,
  Check,
  Copy,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Trash2,
  Plus,
  UsersRound,
  MapPin,
  Swords,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { lobbies as lobbyDb } from "@/lib/db";
import { rankByTier } from "@/lib/ranks";
import { MODES, type Lobby } from "@/types/lobby";
import { cn, timeAgo, slug } from "@/lib/utils";
import { accents, themeStyle } from "@/lib/agent-theme";
import { modeIcons } from "./modes";
import { Icon } from "@/components/ui/Pic";
import type { AgentLite } from "./types";

export function LobbyCard({
  lobby,
  agents,
  onNeedSignIn,
  say,
  inParty,
  changeDemo,
}: {
  lobby: Lobby;
  agents: AgentLite[];
  onNeedSignIn: () => void;
  say: (m: string) => void;
  inParty: boolean;
  changeDemo: (l: Lobby, index: number | "leave" | "close") => void;
}) {
  const { user, profile, ready } = useAuth();
  const uid = ready ? user?.uid : "local";
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const isHost = uid === lobby.hostId;
  const isMember = !!uid && (lobby.memberIds || []).includes(uid);
  const avatar = agents.find((a) => a.icon === lobby.hostAvatarUrl);
  const cover =
    lobby.hostAgent && Object.hasOwn(accents, lobby.hostAgent)
      ? lobby.hostAgent
      : avatar
        ? slug(avatar.name)
        : "clove";
  const ModeIcon = modeIcons[lobby.mode] || Swords;
  const mode = MODES.find((m) => m.id === lobby.mode);
  const host = rankByTier(lobby.hostRankTier);
  const firstOpen =
    lobby.slots.find((s) => s.status === "open" && (!s.restriction || s.restriction.type === "any")) ??
    lobby.slots.find((s) => s.status === "open");

  const copy = async () => {
    if (!lobby.partyCode) return say("The host has not added a party code yet.");
    try {
      await navigator.clipboard.writeText(lobby.partyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      say(`Code: ${lobby.partyCode}`);
    }
  };
  const join = async (index: number) => {
    if (ready && !user) return onNeedSignIn();
    if (inParty) return say("Leave your current party first.");
    if (!ready || !user) return changeDemo(lobby, index);
    setBusy(true);
    try {
      await lobbyDb.join(lobby.id, index, {
        uid: user.uid,
        name: profile?.riotName ? `${profile.riotName}#${profile.riotTag}` : profile?.displayName || "Agent",
        avatar: profile?.playerCardUrl || user.photoURL,
        rankTier: profile?.rankTier || 0,
      });
      say(
        lobby.partyCode
          ? "Seat claimed. Copy the code and join in game."
          : "Seat claimed. Waiting for a party code.",
      );
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const leave = async () => {
    if (!ready) return changeDemo(lobby, "leave");
    if (!user) return;
    setBusy(true);
    try {
      await lobbyDb.leave(lobby.id, user.uid);
      say("You left the party.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const close = async () => {
    if (!ready) return changeDemo(lobby, "close");
    setBusy(true);
    try {
      await lobbyDb.close(lobby.id);
      say("Party closed.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className={cn("card lobby flex h-full flex-col", isMember && "border-teal")}
      style={themeStyle(cover)}
    >
      <div className={cn("lobby-cover", lobby.mode)}>
        <img className="lobby-art" src={`/agents/${cover}-icon.webp`} alt="" />
        <div className="mode-tag">
          <ModeIcon size={21} strokeWidth={2.6} />
          {mode?.label || lobby.mode}
        </div>
        <div className="lobby-stats">
          <span>
            <MapPin size={14} />
            {lobby.server}
          </span>
          <span>
            {lobby.micRequired ? <Mic size={14} /> : <MicOff size={14} />}{" "}
            {lobby.micRequired ? "Mic on" : "Optional"}
          </span>
        </div>
      </div>
      <header className="flex items-center gap-3">
        <div className="lobby-avatar" style={{ backgroundColor: avatar && accents[slug(avatar.name)] }}>
          {lobby.hostAvatarUrl ? (
            <img src={lobby.hostAvatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            lobby.hostName.slice(0, 1).toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-extrabold tracking-tight" title={lobby.hostName}>
            {lobby.hostName.includes("#") && ready ? (
              <Link className="hover:text-val" href={"/profile?player=" + encodeURIComponent(lobby.hostName)}>
                {lobby.hostName.split("#")[0]}
              </Link>
            ) : (
              lobby.hostName.split("#")[0]
            )}
            <span className="text-sm font-semibold text-fg-3">
              {lobby.hostName.includes("#") && "#" + lobby.hostName.split("#")[1]}
            </span>
          </h3>
          <p className="flex items-center gap-1.5 text-xs font-bold text-fg-2">
            <img src={host.icon} alt="" className="h-5 w-5" />
            {host.name}
            {lobby.hostRankCheckedAt && (
              <span
                className="text-teal"
                title={`Rank checked via HenrikDev on ${new Date(lobby.hostRankCheckedAt).toLocaleDateString()}`}
              >
                <BadgeCheck size={15} aria-label="Verified PC rank" />
              </span>
            )}
          </p>
        </div>
        <span className="seat-count">
          <UsersRound size={16} /> {lobby.memberCount}/{lobby.maxMembers}
        </span>
      </header>
      <ul className="grid grid-cols-5 gap-2" aria-label="Seats">
        {lobby.slots.map((s) => {
          const a = s.restriction?.type === "agent" ? agents.find((x) => x.id === s.restriction?.value) : null;
          const icon = s.status === "filled" ? a?.icon || s.userAvatarUrl : s.restriction?.iconUrl || a?.icon;
          const label =
            s.status === "filled"
              ? s.userName || "Taken"
              : s.status === "locked"
                ? "Locked"
                : s.restriction?.type === "any" || !s.restriction
                  ? "Open"
                  : s.restriction.displayName || "Open";
          const canJoin = s.status === "open" && !isMember && !busy;
          return (
            <li key={s.index}>
              <button
                type="button"
                disabled={!canJoin}
                onClick={() => join(s.index)}
                title={label}
                aria-label={`Seat ${s.index + 1}: ${label}`}
                className={cn(
                  "flex w-full flex-col items-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold leading-tight",
                  s.status === "filled"
                    ? "border-line bg-ink-3 text-fg-2"
                    : s.status === "locked"
                      ? "border-line/50 bg-ink/40 text-fg-3"
                      : "border-dashed border-line-2 bg-ink/40 text-fg-2 hover:border-val hover:text-val",
                )}
              >
                <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-md">
                  {s.status === "locked" ? (
                    <Lock size={14} />
                  ) : icon ? (
                    <Icon
                      src={icon}
                      alt=""
                      size={32}
                      className={cn(
                        "h-8 w-8 object-cover",
                        s.restriction?.type === "role" && s.status !== "filled" && "p-1.5",
                      )}
                    />
                  ) : s.status === "open" ? (
                    <Plus size={18} />
                  ) : (
                    <span className="font-display text-sm text-fg">
                      {(s.userName || "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </span>
                <span className="w-full truncate text-center leading-tight">{s.index === 0 ? "Host" : label}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between text-xs font-semibold text-fg-3">
        <span>
          {rankByTier(lobby.minRank).name} – {rankByTier(lobby.maxRank).name}
        </span>
        <span>{timeAgo(lobby.createdAt)}</span>
      </div>
      {lobby.note && <p className="break-words text-sm text-fg-2">{lobby.note}</p>}
      <footer className="mt-auto flex gap-2 pt-1">
        {!isMember && (
          <button
            className="btn-primary flex-1"
            disabled={busy || !firstOpen}
            onClick={() => firstOpen && join(firstOpen.index)}
          >
            {firstOpen ? "Join party" : "Full"}
          </button>
        )}
        {lobby.partyCode && (
          <button
            type="button"
            onClick={copy}
            className={cn("btn-ghost", isMember && "flex-1", copied && "text-teal")}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
            {copied ? "Copied" : isMember ? lobby.partyCode : "Copy code"}
          </button>
        )}
        {isMember && !lobby.partyCode && (
          <span className="flex-1 self-center text-xs text-fg-3">Waiting for a code</span>
        )}
        {isHost && (
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="btn-ghost text-val"
            aria-label="Close party"
          >
            <Trash2 size={16} />
          </button>
        )}
        {isMember && !isHost && (
          <button type="button" onClick={leave} disabled={busy} className="btn-ghost" aria-label="Leave party">
            <LogOut size={16} />
          </button>
        )}
      </footer>
    </article>
  );
}
