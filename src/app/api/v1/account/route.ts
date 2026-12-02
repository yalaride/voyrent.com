import { z } from "zod";

import { serverEnv } from "@/lib/config/env";
import { ApiClientError, jsonOk, runRoute } from "@/server/http/envelope";

const profileSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  status: z.enum(["active", "disabled"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const TIMEOUT_MS = 8_000;

export async function GET(request: Request) {
  return runRoute(async () => {
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) {
      throw new ApiClientError("Sign in to view your profile.", "UNAUTHORIZED", { status: 401 });
    }
    const baseUrl =
      serverEnv.IAM_BASE_URL ??
      (serverEnv.APP_ENV === "development" ? "http://127.0.0.1:9080" : undefined);
    if (!baseUrl) {
      throw new ApiClientError("The account service is not configured.", "API_NOT_CONFIGURED", {
        status: 501,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(new URL("/api/v1/iam/users/me", baseUrl), {
        headers: { Accept: "application/json", Authorization: authorization },
        cache: "no-store",
        signal: controller.signal,
      });
      const body = (await response.json().catch(() => null)) as
        | { success?: boolean; data?: unknown; message?: string }
        | unknown;
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "message" in body && typeof body.message === "string"
            ? body.message
            : "The account service rejected the request.";
        throw new ApiClientError(message, response.status === 401 ? "UNAUTHORIZED" : "UPSTREAM_ERROR", {
          status: response.status === 401 ? 401 : 502,
        });
      }
      const data = body && typeof body === "object" && "data" in body ? body.data : body;
      const parsed = profileSchema.safeParse(data);
      if (!parsed.success) {
        throw new ApiClientError("The account service returned an unexpected profile.", "INVALID_UPSTREAM", {
          status: 502,
        });
      }
      return jsonOk(parsed.data);
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new ApiClientError("The account service timed out.", "UPSTREAM_TIMEOUT", { status: 504 });
      }
      throw new ApiClientError("The account service is unreachable.", "UPSTREAM_UNAVAILABLE", { status: 502 });
    } finally {
      clearTimeout(timer);
    }
  });
}
