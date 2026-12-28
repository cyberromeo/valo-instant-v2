import { NextRequest, NextResponse } from "next/server";
import { henrikConfigured, parseRiotId, verifyRank } from "@/lib/henrik";
import { rankError, rankStore, sessionUid } from "@/lib/rank-auth";

export async function POST(req: NextRequest) {
  let step = "session";
  try {
    const id = parseRiotId(await req.json().catch(() => null));
    if (!henrikConfigured())
      return NextResponse.json(
        { notConfigured: true, error: "Live rank lookup is unavailable." },
        { status: 503 },
      );
    const uid = await sessionUid(req);
    step = "admin";
    const db = await rankStore();
    step = "rank";
    const result = await verifyRank(id);
    step = "save";
    await db
      .collection("users")
      .doc(uid)
      .update({ ...result, updatedAt: result.rankCheckedAt });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return rankError(error, step);
  }
}
