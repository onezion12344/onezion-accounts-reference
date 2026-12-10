import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { appUrl } from "./env";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

export function json<T>(data: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json(data, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      ...init?.headers,
    },
  });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code, message } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...headers,
      },
    },
  );
}

export async function readJson<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<{ data: z.infer<S> } | { response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      response: apiError(
        400,
        "invalid_json",
        "Request body must be valid JSON.",
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      response: apiError(
        400,
        "invalid_input",
        "Check the submitted fields and try again.",
      ),
    };
  }

  return { data: parsed.data };
}

/**
 * Same-origin check for cookie-authenticated mutations. Requests without an
 * Origin header (server-to-server, curl) are allowed; browsers always send
 * Origin on cross-site POSTs, and session cookies are SameSite=Lax.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).origin === appUrl();
  } catch {
    return false;
  }
}

export function assertSameOrigin(request: Request): NextResponse | null {
  if (isSameOrigin(request)) return null;
  return apiError(403, "bad_origin", "Request origin is not allowed.");
}

export async function safeRoute(
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    console.error(
      "[api] unhandled error:",
      error instanceof Error ? error.message : "unknown error",
    );
    return apiError(
      500,
      "server_error",
      "Something went wrong. Try again.",
    );
  }
}
