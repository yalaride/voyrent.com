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
  waitForClaim,
  waitForHandoff,
  type AuthHandoff,
} from "@/features/auth/session";
import { accountRole, tokenSet } from "@/features/auth/token";
import { safeReturnPath } from "@/features/auth/start-sign-in";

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

async function releasedByOtherTab(state: string): Promise<boolean> {
  return waitForClaim(state);
}

export async function finishSignIn(): Promise<{ stay: string } | { leave: true } | { close: true }> {
  const params = new URLSearchParams(window.location.search);
  const keycloakError = params.get("error");
  const code = params.get("code");
  const state = params.get("state");
  const issuer = params.get("iss");
  if (issuer && issuer.replace(/\/$/, "") !== authConfig.issuer) {
    throw new Error("Sign-in could not be verified");
  }

  if (!code && !state && !keycloakError && readClaimedHandoff()) return { close: true };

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
    const leave = role === "staff" ? authConfig.internalUrl : authConfig.dealerUrl;
    publishHandoff({ state, at: Date.now(), returnTo: transaction.returnTo, leave });
    discardTransaction(state);
    clearSession();
    if (await releasedByOtherTab(state)) return { close: true };
    window.location.replace(leave);
    return { leave: true };
  }
  saveSession(tokens);
  publishHandoff({ state, at: Date.now(), returnTo: transaction.returnTo, session: tokens });
  discardTransaction(state);
  if (await releasedByOtherTab(state)) return { close: true };
  return { stay: safeReturnPath(transaction.returnTo) };
}
