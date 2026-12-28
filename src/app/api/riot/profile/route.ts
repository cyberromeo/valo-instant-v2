import { parseRiotId } from "@/lib/henrik";
import { sessionUid, rankError } from "@/lib/rank-auth";
import { playerReport } from "@/lib/player-report";

export async function POST(req: Request) {
  try {
    const id = parseRiotId(await req.json().catch(() => null));
    await sessionUid(req);
    return Response.json(await playerReport(id), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return rankError(error, "stats");
  }
}
