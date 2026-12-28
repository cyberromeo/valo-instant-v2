import "server-only";
import { LookupError } from "./henrik";

// Firebase's accounts:lookup validates the ID token against this project's web key.
// Never use a user ID supplied in the request body for an Admin SDK write.
export async function sessionUid(req: Request): Promise<string> {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  const expired = new LookupError(401, "Please sign in again to check this profile.");
  if (!token) throw expired;
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const key = emulator ? "demo" : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!key) throw new LookupError(503, "Firebase Authentication is not configured on this server.");
  const host = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com`
    : "https://identitytoolkit.googleapis.com";
  const r = await fetch(`${host}/v1/accounts:lookup?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  }).catch(() => {
    throw new LookupError(503, "Firebase Authentication is unavailable. Try again shortly.");
  });
  const body = await r.json().catch(() => null);
  if (!r.ok && [400, 401].includes(r.status) && !body?.error?.message?.includes("API_KEY")) throw expired;
  if (!r.ok)
    throw new LookupError(
      503,
      "Firebase couldn't check the session. Check the project's Authentication API settings.",
    );
  const user = body?.users?.[0];
  if (user?.disabled || typeof user?.localId !== "string" || !user.localId || user.localId.includes("/"))
    throw expired;
  return user.localId;
}

export function serviceAccount(raw: string, projectId: string) {
  let value = raw.trim().replace(/^'|'$/g, "");
  if (/^[A-Za-z0-9+/=\r\n]+$/.test(value)) value = Buffer.from(value, "base64").toString("utf8");
  try {
    // A multiline editor may have turned the PEM's escaped newlines into real ones.
    value = value.replace(/-----BEGIN PRIVATE KEY-----[\s\S]*?-----END PRIVATE KEY-----/g, (pem) =>
      pem.replace(/\r?\n/g, "\\n"),
    );
    let data = JSON.parse(value);
    if (typeof data === "string") data = JSON.parse(data);
    const id = data.project_id || data.projectId;
    const clientEmail = data.client_email || data.clientEmail;
    const privateKey = (data.private_key || data.privateKey).replace(/\\n/g, "\n");
    if (!id || !clientEmail || !privateKey) throw new Error();
    if (id !== projectId)
      throw new LookupError(
        503,
        "The Firebase Admin credentials belong to another project. Check the project ID.",
      );
    return { projectId, clientEmail, privateKey };
  } catch (error) {
    if (error instanceof LookupError) throw error;
    throw new LookupError(
      503,
      "Firebase Admin needs the complete service account JSON in FIREBASE_SERVICE_ACCOUNT_JSON.",
    );
  }
}

function adminKey() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const account = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  return account || (clientEmail && privateKey && JSON.stringify({ projectId, clientEmail, privateKey }));
}

export function rankSavingConfigured() {
  return !!(
    adminKey() ||
    !process.env.VERCEL ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.FIRESTORE_EMULATOR_HOST
  );
}

export async function rankStore() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) throw new LookupError(503, "The server is missing its Firebase project ID.");
  const raw = adminKey();
  if (!rankSavingConfigured()) {
    throw new LookupError(
      503,
      "Rank saving needs Firebase Admin credentials on Vercel. Set FIREBASE_SERVICE_ACCOUNT_JSON for Production and redeploy.",
    );
  }
  const { applicationDefault, cert, getApps, initializeApp } = await import("firebase-admin/app");
  const app =
    getApps()[0] ??
    initializeApp({ projectId, credential: raw ? cert(serviceAccount(raw, projectId)) : applicationDefault() });
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(app);
}

export function rankError(error: unknown, step: string) {
  if (error instanceof LookupError) return Response.json({ error: error.message }, { status: error.status });
  const code = (error as { code?: string | number })?.code;
  console.error("Player lookup failed", step, code ?? "unknown");
  const message =
    code === 7 || code === 16
      ? "Firebase Admin lacks permission to update player profiles."
      : code === 5
        ? "The player profile was not found in Firestore. Sign in again to create it."
        : code === "app/invalid-credential"
          ? "Firebase Admin rejected the service account key. Check the Production credentials."
          : step === "save"
            ? "Couldn't write the rank to Firestore. Check the server credentials and database permissions."
            : step === "admin"
              ? "Firebase Admin could not start. Check the Production service account and project ID."
              : "Player data is temporarily unavailable. Try again shortly.";
  return Response.json({ error: message }, { status: 503 });
}
