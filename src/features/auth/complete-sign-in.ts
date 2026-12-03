import { authConfig, callbackUri } from "@/features/auth/config";
import {
  claimHandoff,
  clearSession,
  discardTransaction,
  peekTransaction,
  publishHandoff,
  readClaimedHandoff,
  readHandoff,
  saveSession,
  waitForHandoff,
  type AuthHandoff,
} from "@/features/auth/session";
import { accountRole, tokenSet } from "@/features/auth/token";
import { currentLocale, safeReturnPath } from "@/features/auth/start-sign-in";

function portalUrl(base: string): string {
  const url = new URL(base);
  url.searchParams.set("lang", currentLocale());
  return url.toString();
}

function adoptHandoff(handoff: AuthHandoff): { stay: string } | { leave: true } {
  claimHandoff(handoff.state);
  window.history.replaceState(null, "", "/callback");
  if (handoff.leave) {
    clearSession();
    window.location.replace(handoff.leave);
    return { leave: true };
  }
  if (handoff.session) saveSession(handoff.session);
  return { stay: safeReturnPath(handoff.returnTo) };
}

export async function finishSignIn(): Promise<{ stay: string } | { leave: true }> {
  const params = new URLSearchParams(window.location.search);
  const keycloakError = params.get("error");
  const code = params.get("code");
  const state = params.get("state");
  const issuer = params.get("iss");
  if (issuer && issuer.replace(/\/$/, "") !== authConfig.issuer) {
    throw new Error("Sign-in could not be verified");
  }

  if (!code && !state && !keycloakError) {
    const claimed = readClaimedHandoff();
    if (claimed) return adoptHandoff(claimed);
  }

  const alreadyFinished = readHandoff(state);
  if (alreadyFinished) return adoptHandoff(alreadyFinished);
  if (keycloakError) {
    const handoff = await waitForHandoff(state);
    if (handoff) return adoptHandoff(handoff);
    throw new Error(params.get("error_description") || keycloakError);
  }

  const transaction = peekTransaction(state);
  if (!code || !state || !transaction) {
    const handoff = await waitForHandoff(state);
    if (handoff) return adoptHandoff(handoff);
    throw new Error("Sign-in could not be verified");
  }
  window.history.replaceState(null, "", "/callback");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: authConfig.clientId,
    code,
    redirect_uri: callbackUri(),
    code_verifier: transaction.verifier,
  });
  const response = await fetch(authConfig.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    const handoff = await waitForHandoff(state);
    if (handoff) return adoptHandoff(handoff);
    throw new Error("Keycloak rejected the authorization code");
  }
  const tokens = tokenSet((await response.json()) as Parameters<typeof tokenSet>[0]);
  const role = accountRole(tokens.accessToken);
  if (role === "staff" || role === "tenant") {
    const leave = portalUrl(role === "staff" ? authConfig.internalUrl : authConfig.dealerUrl);
    publishHandoff({ state, at: Date.now(), returnTo: transaction.returnTo, leave });
    discardTransaction(state);
    clearSession();
    window.location.replace(leave);
    return { leave: true };
  }
  saveSession(tokens);
  publishHandoff({ state, at: Date.now(), returnTo: transaction.returnTo, session: tokens });
  discardTransaction(state);
  return { stay: safeReturnPath(transaction.returnTo) };
}
