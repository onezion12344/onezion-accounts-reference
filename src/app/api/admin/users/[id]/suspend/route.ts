import { NextRequest } from "next/server";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { getAuthContext } from "@/lib/session";
import { adminSuspendSchema } from "@/lib/validators";

export async function POST(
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
      "admin:user:suspend:ip",
      requestIp(request),
      RATE_LIMITS.adminIp,
    );
    if (limited) return limited;

    const { id } = await params;
    if (id === auth.user.id) {
      return apiError(
        400,
        "cannot_suspend_self",
        "You cannot suspend your own account.",
      );
    }

    const body = await readJson(request, adminSuspendSchema);
    if ("response" in body) return body.response;

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!target) {
      return apiError(404, "not_found", "User not found.");
    }

    await prisma.user.update({
      where: { id },
      data: { disabledAt: body.data.suspended ? new Date() : null },
    });

    if (body.data.suspended) {
      await prisma.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await recordAudit({
      event: body.data.suspended
        ? "admin_user_suspended"
        : "admin_user_restored",
      userId: auth.user.id,
      request,
      metadata: { targetUserId: id },
    });

    return json({ ok: true, suspended: body.data.suspended });
  });
}
