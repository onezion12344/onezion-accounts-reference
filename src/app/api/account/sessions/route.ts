import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, json, safeRoute } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import {
  getAuthContext,
  revokeOtherSessions,
} from "@/lib/session";

export async function DELETE(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const auth = await getAuthContext();
    if (!auth) {
      return apiError(401, "unauthenticated", "Sign in required.");
    }

    const count = await revokeOtherSessions(
      auth.user.id,
      auth.session.id,
    );

    if (count > 0) {
      await recordAudit({
        event: "sessions_revoked",
        userId: auth.user.id,
        request,
        metadata: { count },
      });
    }

    return json({ ok: true, revoked: count });
  });
}
