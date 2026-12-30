import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/metadata";
import { API_BASE_URL } from "@/lib/utils";
import { clearSession, getSessions, saveSession, type AccountSession, type SessionRole } from "@/lib/session";
import editorial from "@/assets/editorial.asset.json";

export const Route = createFileRoute("/account")({
  head: () => pageHead("Your account", "Sign in or create your Pel account."),
  component: AccountPage,
});

type Mode = "login" | "register" | "forgot";
const API = API_BASE_URL;

function isSession(value: unknown): value is AccountSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate["name"] === "string" &&
    typeof candidate["email"] === "string" &&
    typeof candidate["token"] === "string" &&
    typeof candidate["isAdmin"] === "boolean"
  );
}

async function readApiResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  const body = await response.text();
  let data: Record<string, unknown> = {};

  if (body && contentType.includes("json")) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Expected a JSON object.");
      }
      data = parsed as Record<string, unknown>;
    } catch {
      throw new Error(`The server returned invalid JSON (HTTP ${response.status}).`);
    }
  } else if (body.trimStart().startsWith("<")) {
    throw new Error(
      `The API returned a web page instead of API data (HTTP ${response.status}). Check that VITE_API_URL points to the backend (currently ${API}) and that the backend is running.`,
    );
  } else if (body) {
    throw new Error(`The server returned an unexpected response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const detail = data["detail"] ?? data["message"] ?? data["title"];
    throw new Error(
      typeof detail === "string" ? detail : `Request failed (HTTP ${response.status}).`,
    );
  }
  return data;
}

function AccountPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [existingAccount, setExistingAccount] = useState(false);
  const [sessions, setSessions] = useState<{ admin: AccountSession | null; customer: AccountSession | null }>({ admin: null, customer: null });
  const navigate = useNavigate();
  useEffect(() => {
    setSessions(getSessions());
  }, []);

  async function signOut(role: SessionRole) {
    const session = sessions[role];
    if (session) {
      try {
        await fetch(`${API}/api/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.token}` },
        });
      } catch {
        /* Local sign out still works offline. */
      }
    }
    clearSession(role);
    setSessions(getSessions());
    setMessage("Youâ€™re signed out.");
    window.dispatchEvent(new Event("forme-session-change"));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setExistingAccount(false);
    try {
      if (mode === "forgot") {
        const response = await fetch(`${API}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        await readApiResponse(response);
        setMessage(
          "If an account exists for this email, password reset instructions will be sent.",
        );
      } else {
        const endpoint = mode === "register" ? "register" : "login";
        const response = await fetch(`${API}/api/auth/${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "register" ? { name, email, password } : { email, password },
          ),
        });
        const data = await readApiResponse(response);
        if (!isSession(data)) {
          throw new Error(
            "The backend response is missing account session details. Check that the frontend is connected to the correct backend.",
          );
        }
        saveSession(data);
        setSessions(getSessions());
        window.dispatchEvent(new Event("forme-session-change"));
        await navigate({ to: data.isAdmin ? "/admin" : "/customer" });
      }
    } catch (e) {
      const detail = e instanceof Error ? e.message : "";
      const accountAlreadyExists =
        mode === "register" &&
        (detail.toLowerCase().includes("already exists") || detail.includes("HTTP 409"));
      setExistingAccount(accountAlreadyExists);
      setError(
        accountAlreadyExists
          ? "An account with this email already exists. Sign in with it instead."
          : e instanceof TypeError
          ? `Cannot reach the backend at ${API}. Start the backend on port 8081 and check that VITE_API_URL points to it. If the backend is running, check its CORS setting for this frontend's address.`
          : e instanceof Error
            ? e.message
            : "Unable to complete the request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "register"
      ? "A little more considered."
      : mode === "forgot"
        ? "Reset your password."
        : "Welcome back.";
  return (
    <main className="account-page">
      <div
        className="account-image"
        role="img"
        aria-label="Quiet, sunlit home interior"
        style={{
          backgroundImage: `linear-gradient(180deg,transparent 42%,rgba(22,30,24,.48)),url('${editorial.url}')`,
        }}
      >
        <div className="account-image-copy">
          <span className="eyebrow">CUMT / YOUR EVERYDAY</span>
          <p>
            Make room for
            <br />
            <em>what matters.</em>
          </p>
        </div>
        <span className="account-image-caption">Objects with intention.</span>
      </div>
      <section className="account-panel">
        <Link to="/" className="account-wordmark">
          CUMT<span>Â®</span>
        </Link>
        <div className="account-form-wrap">
          <>
            {(sessions.admin || sessions.customer) && (
              <div className="account-signed-in">
              <span className="account-kicker">
                <LockKeyhole size={14} /> YOUR Pel ACCOUNT
              </span>
                <h1>Accounts signed in</h1>
                {sessions.admin && (
                  <div className="account-session-card">
                    <p className="account-intro">Admin: {sessions.admin.email}</p>
                    <Button asChild className="account-submit" variant="outline">
                      <Link to="/admin">Open admin dashboard <ArrowRight size={16} /></Link>
                    </Button>
                    <Button className="account-submit" variant="outline" onClick={() => void signOut("admin")}>
                      Sign out admin <ArrowRight size={16} />
                    </Button>
                  </div>
                )}
                {sessions.customer && (
                  <div className="account-session-card">
                    <p className="account-intro">Customer: {sessions.customer.email}</p>
                    <Button asChild className="account-submit" variant="outline">
                      <Link to="/customer">Open customer dashboard <ArrowRight size={16} /></Link>
                    </Button>
                    <Button className="account-submit" variant="outline" onClick={() => void signOut("customer")}>
                      Sign out customer <ArrowRight size={16} />
                    </Button>
                  </div>
                )}
                {message && <p className="account-success" role="status">{message}</p>}
              </div>
            )}
            <div className="account-login-section">
              <span className="account-kicker">
                <LockKeyhole size={14} /> {sessions.admin || sessions.customer ? "SIGN IN TO ANOTHER ACCOUNT" : "YOUR Pel ACCOUNT"}
              </span>
              <h1>{title}</h1>
              <p className="account-intro">
                {mode === "register"
                  ? "Create an account to keep your considered pieces close."
                  : mode === "forgot"
                    ? "Enter the email associated with your account and we’ll send reset instructions."
                    : "Sign in to see your orders, saved pieces and details."}
              </p>
              {mode === "forgot" && (
                <button
                  className="account-back"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  <ArrowLeft size={15} /> Back to sign in
                </button>
              )}
              <form className="account-form" onSubmit={submit}>
                {mode === "register" && (
                  <label>
                    Your name
                    <Input
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Name"
                      required
                    />
                  </label>
                )}
                <label>
                  Email address
                  <Input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </label>
                {mode !== "forgot" && (
                  <label>
                    Password
                    <div className="password-field">
                      <Input
                        type={visible ? "text" : "password"}
                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                        minLength={mode === "register" ? 8 : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setVisible(!visible)}
                        aria-label={visible ? "Hide password" : "Show password"}
                      >
                        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </label>
                )}
                {mode === "login" && (
                  <button
                    type="button"
                    className="account-forgot"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setMessage("");
                    }}
                  >
                    Forgot password?
                  </button>
                )}
                {error && (
                  <p className="account-error" role="alert">
                    {error}
                  </p>
                )}
                {existingAccount && (
                  <button
                    type="button"
                    className="account-forgot"
                    onClick={() => {
                      setMode("login");
                      setError("");
                      setExistingAccount(false);
                    }}
                  >
                    Go to sign in
                  </button>
                )}
                {message && (
                  <p className="account-success" role="status">
                    {message}
                  </p>
                )}
                <Button className="account-submit" type="submit" disabled={busy}>
                  {busy
                    ? "Please waitâ€¦"
                    : mode === "register"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Send reset instructions"
                        : "Sign in"}
                  <ArrowRight size={16} />
                </Button>
              </form>
              {mode !== "forgot" && (
                <p className="account-switch">
                  {mode === "login" ? "New to Pel?" : "Already have an account?"}{" "}
                  <button
                    onClick={() => {
                      setMode(mode === "login" ? "register" : "login");
                      setError("");
                      setMessage("");
                    }}
                  >
                    {mode === "login" ? "Create an account" : "Sign in"}
                  </button>
                </p>
              )}
              <p className="account-terms">
                By continuing, you agree to our <a href="/terms">Terms</a> and{" "}
                <a href="/privacy">Privacy Policy</a>.
              </p>
            </div>
          </>
        </div>
        <div className="account-footer">
          <span>Â© CUMT 2026</span>
          <Link to="/shop" search={{}}>
            Continue shopping <ArrowRight size={13} />
          </Link>
        </div>
      </section>
    </main>
  );
}
