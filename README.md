# VALO INSTANT v2

Find a Valorant party in seconds, and read the whole game. A complete rebuild of [valo-instant](https://github.com/cyberromeo/valo-instant) on **Next.js + TypeScript + Tailwind + Firebase**, with every feature of [ValWiki](https://cyberromeo.github.io/valwiki/) folded in. By **SRIHARI**.

## Party finder first

Both `/` and `/party` open the LFG board. Create a party, pick an open seat, or use Join party to take an unrestricted seat first. Region, mode, server, rank, requested agent and mic controls filter the board.

Use the arrows, portraits or grid on the banner to change themes. Select **Agents** to browse the full roster at `/wiki/agents`, search by ability, filter by role and apply a theme. New party cards pick up the host’s theme. Clove is the default. The selection is saved in this browser. Each agent detail page temporarily uses that agent’s own accent. The palette lives in `src/lib/agent-theme.ts`. The bundled agent roster, portraits, ability art and rank badges come from valorant-api.com. Update `src/data/agents.json`, `public/agents` and the palette together when adding a theme. The wiki still requests live game data.

## Features

**Party finder** (was Appwrite, now Firestore with live listeners)
- Browse open parties by region (AP / NA / EU / LATAM / BR / KR) and mode (Competitive, Premier, Unrated, Swift Play, Spike Rush, Deathmatch); updates live.
- Filters: server, mic required, minimum rank, open seat for a specific agent.
- Create a party: mode, region + server, party code, min/max rank, mic, a note, and five seats each set to anyone / a role / a specific agent / locked.
- Claim a seat (transaction-safe, no double booking), leave, host closes; parties expire after one hour.
- Copy the party code with one tap and paste it into Valorant's Join Party box.
- Sign in with Google or email (Firebase Auth); profile with Riot ID link, rank, region and "my parties".
- Riot ID rank lookup through HenrikDev when `HENRIK_API_KEY` is set; a clear "not connected" state and manual rank pick when it is not.
- Firestore security rules and composite indexes live in the repo; emulator config for local development.

**Crosshairs** (new)
- 436 working crosshair codes: 352 pro players' current crosshairs (TenZ, aspas, Demon1, Derke, yay, Boaster and more), 20 classic styles (dot, circle, box, diamond, cross) and 64 fun ones (Among Us, Cat, Flappy Bird, Smiley…). Collected 2026-10-11 from ProSettings.net player pages, Crosshair Canvas, THESPIKE.GG and AimCodes; each item keeps its source link.
- Every code is checked by `src/lib/crosshair.ts`, a parser/validator for the in-game profile code format (general, primary `P`, ADS `A`, sniper `S`; key ranges enforced). Codes that fail are dropped.
- Previews are drawn from the code itself (SVG: colour or custom hex, outlines as a frame with their own opacity, inner/outer lines with separate vertical length, offsets, centre dot), over map art cropped from the official splashes or plain dark/gray/light backdrops.
- `/crosshairs`: search by player, team or style, filter by type (Pros / Styles / Fun) and colour, switch the backdrop, copy any code in one tap.
- `/crosshairs/[id]`: big preview with backdrop and zoom (zoomed, real 1080p size, 2×, 4×), ADS view when the code has one, full settings breakdown, source and date.
- `/crosshairs/build`: build your own with sliders or paste any code to start from it; the code updates live.
- Crosshairs are part of the global search.

**Wiki** (all of ValWiki, from valorant-api.com, no key)
- Agents with role filter and search; agent page with portrait, lore, role, abilities C/Q/E/X, same-role agents, previous/next.
- Arsenal by class with cost and fire rate; weapon page with handling gauges, damage-by-range table, and every skin filterable by edition with variants, upgrade levels and in-game preview video.
- Maps: competitive pool and mode maps; map page with coordinates, the minimap with every callout plotted, area highlighting and full screen.
- Ranks Iron to Radiant; player cards, gun buddies, sprays (animated ones play), titles (tap to copy), bundles, currency, seasons timeline with the live act, game modes, level borders.
- Global search (`/` or `Cmd/Ctrl K`) across agents, abilities, weapons, 1,400+ skins, maps, cards, buddies, sprays and titles.
- "Shoot the Blind": Reyna's 30-second aim trainer with saved best score, streaks and touch support.

**Live**
- Server status and planned maintenance for every region from Riot's public status feed.
- Esports headlines from vlr.gg.

## Run it

Use Node.js 22 or newer.

```sh
npm ci
cp .env.example .env.local   # fill in the Firebase web config
npm run dev
```

Without a Firebase config the app still runs: the wiki, status and news work, and the party finder runs in demo mode. Creating, joining and leaving sample parties only affects the current page. Refreshing resets the demo. Sample codes do not work in Valorant.

### Player profiles

`/profile` has Overview, Matches and Premier tabs. Signed-out visitors see a labeled example. Sign in to search a Riot ID or choose **Account** to link your own. A party host’s Riot ID links to the same view. Searching never updates the linked account.

The authenticated `POST /api/riot/profile` endpoint uses HenrikDev v1 account, v3 PC MMR, v4 competitive matches and v2 Premier by player. It never sends raw player UUIDs or complete match payloads to the browser. A missing team or a match history outage leaves the remaining sections usable. The Premier endpoint provides member IDs. Names come from the player and teammates in the latest matches.

The sample includes completed games among the last ten competitive results. ACS and ADR use the total rounds played. Headshot percentage uses hits, K/D uses total kills and deaths, and wins are divided by all completed games, including draws.

### PC rank verification

1. Configure Firebase web settings, enable email/password or Google authentication and create a Firestore database. Deploy the updated Firestore rules before accepting rank checks.
2. Set `HENRIK_API_KEY` on the server. Give the Firebase Admin SDK access to the same project via Application Default Credentials or a server secret named `FIREBASE_SERVICE_ACCOUNT_JSON`. Never expose either secret under `NEXT_PUBLIC_`.
3. On Vercel, set both secrets for Production and redeploy. The service account accepts original JSON, a quoted JSON string or base64 JSON. Alternatively, set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` together. The service account needs Firestore write access in the project specified by `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. The web key must allow Firebase Authentication’s Identity Toolkit API. Only the rank write needs Admin credentials.
4. Sign in, open Profile → Account, enter your Riot ID and choose **Verify PC rank**. Without a HenrikDev key, signed-in users can save a manual rank.

The server checks the Firebase ID token with Firebase Authentication’s accounts:lookup endpoint, resolves the region and PUUID through HenrikDev v1 account lookup, then calls `/valorant/v3/mmr/{region}/pc/{name}/{tag}`. It compares PUUIDs and reads the current tier, RR and Elo. Errors leave the existing profile unchanged. The badge records the rank for the supplied Riot ID at the time of the check. It does not prove who owns that ID. Editing rank or region clears verification. Existing parties retain their original host rank snapshot.

Profile documents are owner-readable. The rules restrict verified rank writes to the server and check any verified host snapshot against the profile. Older profiles need a fresh check to display the new badge.

### Checks

```sh
npm test
npm run lint
npm run build
# Optional, requires Firebase CLI and a compatible JDK. Uses a demo project and mocked HenrikDev responses.
firebase emulators:exec --project demo-valo --only auth,firestore "node --import tsx --conditions=react-server --test tests/firebase.integration.ts"
```

### Local Firebase emulator

```sh
npm run emulators            # requires firebase-tools and a compatible JDK
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true npm run dev
```

### Deploying rules and indexes

```sh
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules,firestore:indexes
```

## APIs used
- [valorant-api.com](https://valorant-api.com) — agents, maps, weapons, skins, tiers, game modes, cards, buddies, sprays, titles, currencies, content tiers, seasons, version, bundles, level borders.
- Riot public status feed — `valorant.secure.dyn.riotcdn.net/channels/public/x/status/{region}.json`.
- [vlr.gg RSS](https://www.vlr.gg/rss) — esports news.
- [HenrikDev](https://docs.henrikdev.xyz) (optional, key required) — Riot ID, PC rank, competitive matches and Premier team.

---
Not affiliated with Riot Games. VALORANT and all related assets are trademarks of Riot Games, Inc.
