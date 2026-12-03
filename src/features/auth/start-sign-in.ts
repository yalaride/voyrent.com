import { DEFAULT_LOCALE, isLocale } from "@/domain/geo/locales";
import { authConfig, authConfigured, callbackUri } from "@/features/auth/config";
import { codeChallenge, randomUrlSafe } from "@/features/auth/pkce";
import { clearHandoff, saveTransaction } from "@/features/auth/session";

export function safeReturnPath(path: string | null | undefined): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  try {
    const url = new URL(path, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    if (url.pathname === "/callback" || url.pathname.startsWith("/callback/")) return "/";
    return `${url.pathname}${url.search}`;
  } catch {
    return "/";
  }
}

export function currentLocale(): string {
  const fromDocument = document.documentElement.lang.toLowerCase();
  if (isLocale(fromDocument)) return fromDocument;
  const segment = window.location.pathname.split("/").filter(Boolean)[0] ?? "";
  if (isLocale(segment)) return segment;
  return DEFAULT_LOCALE;
}

export async function startSignIn(): Promise<void> {
  if (!authConfigured()) return;
  clearHandoff();
  const state = randomUrlSafe(16);
  const verifier = randomUrlSafe(32);
  const challenge = await codeChallenge(verifier);
  const returnTo = safeReturnPath(`${window.location.pathname}${window.location.search}`);
  saveTransaction({ state, verifier, returnTo });

  const url = new URL(authConfig.authorizationEndpoint);
  url.searchParams.set("client_id", authConfig.clientId);
  url.searchParams.set("redirect_uri", callbackUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile email roles");
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", state);
  const locale = currentLocale();
  url.searchParams.set("ui_locales", locale);
  url.searchParams.set("kc_locale", locale);
  window.location.assign(url.toString());
}
