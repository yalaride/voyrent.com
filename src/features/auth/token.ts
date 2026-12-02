export type AccountRole = "staff" | "tenant" | "consumer";

type JwtPayload = {
  exp?: number;
  given_name?: string;
  name?: string;
  email?: string;
  realm_access?: { roles?: string[] };
};

export type TokenSet = {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  expiresAt: number;
};

function decodePayload(token: string): JwtPayload {
  const segment = token.split(".")[1];
  if (!segment) return {};
  const base64 = segment.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  try {
    return JSON.parse(atob(padded)) as JwtPayload;
  } catch {
    return {};
  }
}

export function accountRole(accessToken: string): AccountRole | null {
  const roles = decodePayload(accessToken).realm_access?.roles ?? [];
  if (roles.includes("staff")) return "staff";
  if (roles.includes("tenant")) return "tenant";
  if (roles.includes("consumer")) return "consumer";
  return null;
}

export function accountLabel(idToken: string): string {
  const payload = decodePayload(idToken);
  const name = payload.given_name?.trim() || payload.name?.trim();
  if (name) return name;
  const email = payload.email?.trim();
  if (email) return email.split("@")[0] || email;
  return "";
}

export function tokenSet(body: {
  access_token?: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
}): TokenSet {
  if (!body.access_token || !body.id_token) {
    throw new Error("Token response is missing access_token or id_token");
  }
  const expiresIn = typeof body.expires_in === "number" ? body.expires_in : 60;
  return {
    accessToken: body.access_token,
    idToken: body.id_token,
    refreshToken: body.refresh_token,
    expiresAt: Date.now() + expiresIn * 1000,
  };
}
