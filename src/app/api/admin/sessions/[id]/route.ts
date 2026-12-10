import { NextRequest } from "next/server";
import {
  apiError,
  assertSameOrigin,
  json,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { clearAuthCookies, getAuthContext } from "@/lib/session";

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
    if (auth.user.role !== "ADMIN") {
      return apiError(403, "forbidden", "Admin access is required.");
    }

    const limited = await limitRequest(
      request,
      "admin:session:revoke:ip",
      requestIp(request),
      RATE_LIMITS.adminIp,
    );
    if (limited) return limited;

    const { id } = await params;
    const target = await prisma.session.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!target) {
      return apiError(404, "not_found", "Session not found.");
    }

    await prisma.session.update({
      where: { id },
      data: { revokedAt: new Date() },
    });

    if (id === auth.session.id) {
      await clearAuthCookies();
    }

    await recordAudit({
      event: "admin_session_revoked",
      userId: auth.user.id,
      request,
      metadata: { targetUserId: target.userId },
    });

    return json({ ok: true });
  });
}
