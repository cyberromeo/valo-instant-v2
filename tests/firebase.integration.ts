import assert from "node:assert/strict";
import { test } from "node:test";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  setDoc,
  updateDoc,
  doc,
  getDoc,
  terminate,
} from "firebase/firestore";
import { getApps, deleteApp as deleteAdmin } from "firebase-admin/app";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/riot/lookup/route";
import { POST as getReport } from "../src/app/api/riot/profile/route";

test("the server verifies a rank and the rules prevent forged profile and lobby badges", async () => {
  const { FIREBASE_AUTH_EMULATOR_HOST: authHost, FIRESTORE_EMULATOR_HOST: dbHost } = process.env;
  assert.ok(authHost && dbHost, "Run with the Auth and Firestore emulators");
  const projectId = "demo-valo";
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = projectId;
  process.env.HENRIK_API_KEY = "test";
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const app = initializeApp({ apiKey: "demo", projectId });
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://" + authHost);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, dbHost.split(":")[0], Number(dbHost.split(":")[1]));
  const original = globalThis.fetch;

  try {
    const { user } = await signInAnonymously(auth);
    const profile = doc(db, "users", user.uid);
    const party = doc(db, "lobbies", user.uid);
    const base = { uid: user.uid, displayName: "Player", rankTier: 0, rankVerified: false };
    await setDoc(profile, base);
    await assert.rejects(updateDoc(profile, { rankVerified: true, rankCheckedAt: 1 }), {
      code: "permission-denied",
    });

    const id = { name: "Player", tag: "NA1", puuid: "example" };
    globalThis.fetch = (url, init) => {
      if (!String(url).startsWith("https://api.henrikdev.xyz/")) return original(url, init);
      if (String(url).includes("/premier/")) return Promise.resolve(Response.json({}, { status: 404 }));
      if (String(url).includes("/matches/")) return Promise.resolve(Response.json({ status: 200, data: [] }));
      const data = String(url).includes("/account/")
        ? { ...id, region: "na" }
        : { account: id, current: { tier: { id: 12 }, rr: 71 } };
      return Promise.resolve(Response.json({ status: 200, data }));
    };
    const report = await getReport(
      new NextRequest("http://localhost/api/riot/profile", {
        method: "POST",
        headers: { Authorization: "Bearer " + (await user.getIdToken()) },
        body: JSON.stringify(id),
      }),
    );
    assert.equal(report.status, 200);
    const data = await report.json();
    assert.equal(data.tier, 12);
    assert.equal(data.premier, null);
    assert.deepEqual(data.matches, []);
    assert.equal((await getDoc(profile)).data()?.rankVerified, false);
    const result = await POST(
      new NextRequest("http://localhost/api/riot/lookup", {
        method: "POST",
        headers: { Authorization: "Bearer " + (await user.getIdToken()) },
        body: JSON.stringify(id),
      }),
    );
    assert.equal(result.status, 200, await result.text());
    const verified = (await getDoc(profile)).data()!;
    assert.equal(verified.rankTier, 12);
    assert.equal(verified.rankVerified, true);
    await assert.rejects(updateDoc(profile, { rankTier: 27 }), { code: "permission-denied" });
    await updateDoc(profile, { displayName: "New name" });
    const lobby = {
      platform: "pc",
      region: "NA",
      mode: "competitive",
      hostName: "Player#NA1",
      hostRankTier: 12,
      hostId: user.uid,
      hostRankCheckedAt: verified.rankCheckedAt,
      slots: [{ index: 0 }],
      memberIds: [user.uid],
      minRank: 3,
      maxRank: 27,
      createdAt: 1,
      expiresAt: 1000,
    };
    await assert.rejects(setDoc(party, { ...lobby, hostRankTier: 27 }), { code: "permission-denied" });
    await setDoc(party, lobby);
    await assert.rejects(updateDoc(party, { hostName: "Other" }), { code: "permission-denied" });
    await updateDoc(profile, { rankTier: 9, rankVerified: false, rankCheckedAt: null });
    await assert.rejects(setDoc(doc(db, "lobbies", "manual-" + user.uid), lobby), { code: "permission-denied" });
  } finally {
    globalThis.fetch = original;
    await terminate(db);
    await deleteApp(app);
    for (const a of getApps()) await deleteAdmin(a);
  }
});
