import { NextRequest } from "next/server";
import { assertSameOrigin, json, safeRoute } from "@/lib/api";
import { signOutCurrentSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    await signOutCurrentSession(request);
    return json({ ok: true });
  });
}
