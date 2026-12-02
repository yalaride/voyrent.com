const issuer = (
  process.env.NEXT_PUBLIC_KEYCLOAK_ISSUER ?? "http://localhost:8080/realms/voyrent"
).replace(/\/$/, "");

export const authConfig = {
  issuer,
  clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ?? "voyrent-web",
  dealerUrl: (process.env.NEXT_PUBLIC_DEALER_URL ?? "http://localhost:5174").replace(/\/$/, ""),
  internalUrl: (process.env.NEXT_PUBLIC_INTERNAL_URL ?? "http://localhost:5175").replace(/\/$/, ""),
  authorizationEndpoint: `${issuer}/protocol/openid-connect/auth`,
  tokenEndpoint: `${issuer}/protocol/openid-connect/token`,
  logoutEndpoint: `${issuer}/protocol/openid-connect/logout`,
};

export function callbackUri(): string {
  return `${window.location.origin}/callback`;
}

export function authConfigured(): boolean {
  const host = window.location.hostname;
  const local = host === "localhost" || host === "127.0.0.1";
  if (local) return true;
  return !authConfig.issuer.includes("localhost") && !authConfig.issuer.includes("127.0.0.1");
}
