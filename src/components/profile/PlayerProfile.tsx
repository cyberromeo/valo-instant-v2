"use client";
import { useEffect, useState } from "react";
import { RefreshCw, Search, Settings2, UserRound, ArrowLeft, LoaderCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { SignInPanel } from "@/components/party/SignInPanel";
import { ProfileSettings } from "./ProfileSettings";
import type { PlayerReport } from "@/lib/player-stats";
import { sample } from "./sample";
import { ReportView } from "./ReportView";

export function PlayerProfile({
  initial,
  lookupAvailable,
  savingConfigured,
}: {
  initial: string;
  lookupAvailable: boolean;
  savingConfigured: boolean;
}) {
  const { ready, user, profile, loading } = useAuth();
  const own = profile?.riotName && profile.riotTag ? profile.riotName + "#" + profile.riotTag : "";
  const [searched, setSearched] = useState(initial);
  const target = searched || own;
  const [search, setSearch] = useState(initial);
  const [signIn, setSignIn] = useState(false);
  const [settings, setSettings] = useState(false);
  const [revision, refresh] = useState(0);
  const [response, setResponse] = useState<{ key: string; report?: PlayerReport; error?: string }>();
  const showSettings = !!user && (settings || !target || !lookupAvailable);
  const key = [user?.uid, target, own === target ? profile?.rankCheckedAt : "", revision].join("/");
  const inspect = (id: string) => {
    if (!user) setSignIn(true);
    setSettings(false);
    setSearched(id.trim());
    setSearch(id.trim());
    refresh((v) => v + 1);
  };

  useEffect(() => {
    if (!user || showSettings || !target || response?.key === key) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const [name, tag] = target.split("#");
        if (!name || !tag || target.split("#").length !== 2)
          throw new Error("Enter a Riot ID with its tag, like Player#AP1.");
        const token = await user.getIdToken();
        if (controller.signal.aborted) return;
        const r = await fetch("/api/riot/profile", {
          method: "POST",
          signal: controller.signal,
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          body: JSON.stringify({ name, tag }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Profile unavailable.");
        if (!controller.signal.aborted) setResponse({ key, report: data });
      } catch (e) {
        if (!controller.signal.aborted)
          setResponse({ key, error: e instanceof Error ? e.message : "Couldn't load this player. Try again." });
      }
    };
    void load();
    return () => controller.abort();
  }, [user, key, showSettings, target, response?.key]);

  const result = response?.key === key ? response : undefined;
  return (
    <div className="profile-page">
      <div className="profile-toolbar">
        <h1 className="h2">
          Player <span className="text-val">profile</span>
        </h1>
        {ready && lookupAvailable && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inspect(search);
            }}
          >
            <input
              aria-label="Search Riot ID"
              placeholder="Search name#tag"
              maxLength={22}
              required
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Search player">
              <Search size={18} />
            </button>
          </form>
        )}
        {user ? (
          <div className="flex items-center gap-2">
            {!showSettings && (
              <button className="btn-ghost" aria-label="Refresh stats" onClick={() => refresh((v) => v + 1)}>
                <RefreshCw size={16} />
              </button>
            )}
            {searched && own && searched !== own && (
              <button className="btn-ghost" onClick={() => inspect("")}>
                My stats
              </button>
            )}
            {target && lookupAvailable && (
              <button className="btn-ghost" onClick={() => setSettings(!settings)}>
                {showSettings ? (
                  <>
                    <ArrowLeft size={17} />
                    Back to stats
                  </>
                ) : (
                  <>
                    <Settings2 size={17} />
                    Account
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          !loading &&
          ready && (
            <button onClick={() => setSignIn(true)} className="btn-primary">
              <UserRound size={16} />
              Sign in
            </button>
          )
        )}
      </div>
      {loading ? (
        <p role="status">Loading account…</p>
      ) : !user ? (
        <>
          <div className="preview-note">
            <strong>Sample profile</strong>
            <span>
              {!ready
                ? "Local preview · Sign-in requires Firebase."
                : !lookupAvailable
                  ? "Live stats are unavailable. Sign in to manage your account."
                  : target
                    ? `Sign in to look up ${target}.`
                    : savingConfigured
                      ? "Sign in to view live stats, link a Riot ID and verify your rank."
                      : "Sign in to view live stats and link your Riot ID. Rank badges need server setup."}
            </span>
          </div>
          <ReportView data={sample} demo />
        </>
      ) : showSettings ? (
        <ProfileSettings
          lookupAvailable={lookupAvailable}
          canVerify={lookupAvailable && savingConfigured}
          onInspect={inspect}
        />
      ) : result?.error ? (
        <section className="card p-6" role="alert">
          <h2 className="h2 mb-3">Player lookup</h2>
          <p className="mb-5 break-words">{result.error}</p>
          <button className="btn-primary" onClick={() => refresh((v) => v + 1)}>
            Try again
          </button>
        </section>
      ) : result?.report ? (
        <ReportView data={result.report} key={key} />
      ) : (
        <p role="status" className="card flex items-center gap-3 break-all p-6">
          <LoaderCircle className="animate-spin text-val" />
          Loading stats for {target}…
        </p>
      )}
      {signIn && !user && <SignInPanel onClose={() => setSignIn(false)} />}
    </div>
  );
}
