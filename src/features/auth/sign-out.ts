import { authConfig } from "@/features/auth/config";
import { clearHandoff, clearSession, readSession } from "@/features/auth/session";

export function signOut(): void {
  const session = readSession();
  clearSession();
  clearHandoff();
  const url = new URL(authConfig.logoutEndpoint);
  url.searchParams.set("client_id", authConfig.clientId);
  url.searchParams.set("post_logout_redirect_uri", `${window.location.origin}/`);
  if (session?.idToken) url.searchParams.set("id_token_hint", session.idToken);
  window.location.assign(url.toString());
}
