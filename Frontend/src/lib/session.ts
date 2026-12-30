export type AccountSession = {
  name: string;
  email: string;
  token: string;
  isAdmin: boolean;
};

export type SessionRole = "admin" | "customer";

const SESSION_KEYS: Record<SessionRole, string> = {
  admin: "forme_admin_session",
  customer: "forme_customer_session",
};
const LEGACY_SESSION_KEY = "forme_session";

function parseSession(value: unknown): AccountSession | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.name !== "string" ||
    typeof candidate.email !== "string" ||
    typeof candidate.token !== "string" ||
    typeof candidate.isAdmin !== "boolean"
  ) return null;
  return candidate as AccountSession;
}

function migrateLegacySession() {
  const legacy = localStorage.getItem(LEGACY_SESSION_KEY);
  if (!legacy) return;
  try {
    const session = parseSession(JSON.parse(legacy));
    if (session) {
      const role: SessionRole = session.isAdmin ? "admin" : "customer";
      const key = SESSION_KEYS[role];
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(session));
    }
  } catch {
    // Discard malformed legacy data.
  }
  localStorage.removeItem(LEGACY_SESSION_KEY);
}

export function getSession(role: SessionRole): AccountSession | null {
  if (typeof window === "undefined") return null;
  migrateLegacySession();
  const stored = localStorage.getItem(SESSION_KEYS[role]);
  if (!stored) return null;
  try {
    const session = parseSession(JSON.parse(stored));
    if (!session || session.isAdmin !== (role === "admin")) {
      localStorage.removeItem(SESSION_KEYS[role]);
      return null;
    }
    const payload = session.token.split(".")[1];
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (
      !claims || typeof claims !== "object" ||
      typeof (claims as Record<string, unknown>).exp !== "number" ||
      ((claims as Record<string, number>).exp ?? 0) <= Date.now() / 1000 ||
      (claims as Record<string, unknown>).admin !== (role === "admin")
    ) {
      localStorage.removeItem(SESSION_KEYS[role]);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(SESSION_KEYS[role]);
    return null;
  }
}

export function getSessions() {
  return { admin: getSession("admin"), customer: getSession("customer") };
}

export function saveSession(session: AccountSession) {
  const role: SessionRole = session.isAdmin ? "admin" : "customer";
  localStorage.setItem(SESSION_KEYS[role], JSON.stringify(session));
  localStorage.removeItem(LEGACY_SESSION_KEY);
}

export function clearSession(role: SessionRole) {
  localStorage.removeItem(SESSION_KEYS[role]);
}
