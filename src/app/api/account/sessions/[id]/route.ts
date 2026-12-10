import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, json, safeRoute } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import {
  clearAuthCookies,
  getAuthContext,
  revokeSessionById,
} from "@/lib/session";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const auth = await getAuthContext();
    if (!auth) {
      return apiError(401, "unauthenticated", "Sign in required.");
    }

    const { id } = await params;
    const revoked = await revokeSessionById(auth.user.id, id);
    if (!revoked) {
      return apiError(404, "not_found", "Session not found.");
    }

    if (id === auth.session.id) {
      await clearAuthCookies();
    }

    await recordAudit({
      event: "session_revoked",
      userId: auth.user.id,
      request,
      metadata: { currentSession: id === auth.session.id },
    });

    return json({ ok: true, currentSessionRevoked: id === auth.session.id });
  });
}
