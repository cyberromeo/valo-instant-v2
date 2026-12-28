import { NextRequest, NextResponse } from "next/server";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { henrikConfigured, LookupError, parseRiotId, verifyRank } from "@/lib/henrik";

function admin() {
  const account = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  return (
    getApps()[0] ??
    initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      credential: account ? cert(JSON.parse(account)) : applicationDefault(),
    })
  );
}

export async function POST(req: NextRequest) {
  try {
    const id = parseRiotId(await req.json().catch(() => null));
    if (!henrikConfigured())
      return NextResponse.json(
        { notConfigured: true, error: "Live rank lookup is unavailable." },
        { status: 503 },
      );
    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new LookupError(401, "Sign in to verify your rank.");
    const app = admin();
    const auth = await getAuth(app)
      .verifyIdToken(token)
      .catch(() => null);
    if (!auth) throw new LookupError(401, "Sign in again to verify your rank.");
    const result = await verifyRank(id);
    await getFirestore(app)
      .collection("users")
      .doc(auth.uid)
      .update({ ...result, updatedAt: result.rankCheckedAt });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof LookupError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json(
      { error: "Could not save the verified rank. Check the server's Firebase configuration." },
      { status: 503 },
    );
  }
}
