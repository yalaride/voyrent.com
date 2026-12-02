import { authConfig } from "@/features/auth/config";
import { tokenSet, type TokenSet } from "@/features/auth/token";

const SESSION_KEY = "voyrent.auth.session";
const TRANSACTION_KEY = "voyrent.auth.transaction";

const TRANSACTION_MAX_AGE_MS = 15 * 60 * 1000;

export type AuthTransaction = {
  state: string;
  verifier: string;
  returnTo: string;
  createdAt?: number;
};

export function saveTransaction(transaction: AuthTransaction): void {
  const record = { ...transaction, createdAt: Date.now() };
  localStorage.setItem(TRANSACTION_KEY, JSON.stringify(record));
}

function readTransaction(): AuthTransaction | null {
  const raw = localStorage.getItem(TRANSACTION_KEY) ?? sessionStorage.getItem(TRANSACTION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthTransaction;
    if (!parsed.state || !parsed.verifier) return null;
    return parsed;
  } catch {
    return null;
  }
}

function removeTransaction(): void {
  localStorage.removeItem(TRANSACTION_KEY);
  sessionStorage.removeItem(TRANSACTION_KEY);
}

export function peekTransaction(state: string | null): AuthTransaction | null {
  const parsed = readTransaction();
  if (!parsed || !state || parsed.state !== state) return null;
  if (parsed.createdAt && Date.now() - parsed.createdAt > TRANSACTION_MAX_AGE_MS) {
    removeTransaction();
    return null;
  }
  return parsed;
}

export function discardTransaction(state: string): void {
  const parsed = readTransaction();
  if (parsed?.state === state) removeTransaction();
}

const HANDOFF_KEY = "voyrent.auth.handoff";
const CLAIM_KEY = "voyrent.auth.claimed";
const HANDOFF_MAX_AGE_MS = 60_000;

export type AuthHandoff = {
  state: string;
  at: number;
  returnTo: string;
  leave?: string;
  session?: TokenSet;
};

export function publishHandoff(handoff: AuthHandoff): void {
  localStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff));
}

export function readHandoff(state: string | null): AuthHandoff | null {
  if (!state) return null;
  const raw = localStorage.getItem(HANDOFF_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthHandoff;
    if (parsed.state !== state || Date.now() - parsed.at > HANDOFF_MAX_AGE_MS) return null;
    if (!parsed.leave && !parsed.session?.accessToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearHandoff(): void {
  localStorage.removeItem(HANDOFF_KEY);
  localStorage.removeItem(CLAIM_KEY);
}

export function claimHandoff(state: string): void {
  localStorage.setItem(CLAIM_KEY, state);
}

export function handoffClaimed(state: string | null): boolean {
  return !!state && localStorage.getItem(CLAIM_KEY) === state;
}

export function readClaimedHandoff(): AuthHandoff | null {
  return readHandoff(localStorage.getItem(CLAIM_KEY));
}

export function waitForClaim(state: string, waitMs = 6000): Promise<boolean> {
  if (handoffClaimed(state)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const claimed = handoffClaimed(state);
      if (claimed || Date.now() - started >= waitMs) {
        window.clearInterval(timer);
        resolve(claimed);
      }
    }, 100);
  });
}

export function waitForHandoff(state: string | null, waitMs = 2500): Promise<AuthHandoff | null> {
  const ready = readHandoff(state);
  if (ready || !state) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const handoff = readHandoff(state);
      if (handoff || Date.now() - started >= waitMs) {
        window.clearInterval(timer);
        resolve(handoff);
      }
    }, 150);
  });
}

export function readSession(): TokenSet | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as TokenSet;
    if (!session.accessToken || !session.idToken || !session.expiresAt) return null;
    return session;
  } catch {
    return null;
  }
}

export function saveSession(session: TokenSet): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

async function refresh(refreshToken: string): Promise<TokenSet> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: authConfig.clientId,
    refresh_token: refreshToken,
  });
  const response = await fetch(authConfig.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) throw new Error("Refresh failed");
  return tokenSet((await response.json()) as Parameters<typeof tokenSet>[0]);
}

let refreshInFlight: Promise<TokenSet | null> | null = null;

export function loadSession(): Promise<TokenSet | null> {
  const session = readSession();
  if (!session) return Promise.resolve(null);
  if (session.expiresAt > Date.now() + 15_000) return Promise.resolve(session);
  if (!session.refreshToken) {
    clearSession();
    return Promise.resolve(null);
  }
  if (!refreshInFlight) {
    const current = session.refreshToken;
    refreshInFlight = refresh(current)
      .then((next) => {
        saveSession(next);
        return next;
      })
      .catch(() => {
        const latest = readSession();
        if (latest?.refreshToken === current) clearSession();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}
