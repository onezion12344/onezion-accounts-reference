import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, json, safeRoute } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/session";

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
    const removed = await prisma.passkey.deleteMany({
      where: { id, userId: auth.user.id },
    });
    if (removed.count === 0) {
      return apiError(404, "not_found", "Passkey not found.");
    }

    await recordAudit({
      event: "passkey_removed",
      userId: auth.user.id,
      request,
    });

    return json({ ok: true });
  });
}
