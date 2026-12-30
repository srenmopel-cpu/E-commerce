import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { clearSession, getSession } from "@/lib/session";

const API = (import.meta.env["VITE_API_URL"]?.trim() || "http://localhost:8081").replace(
  /\/+$/,
  "",
);

export function AdminLogout() {
  const navigate = useNavigate();

  async function signOut() {
    const session = getSession("admin");
    if (session) {
      try {
        await fetch(`${API}/api/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.token}` },
        });
      } catch {
        // Local sign out still works when the API is unavailable.
      }
    }
    clearSession("admin");
    window.dispatchEvent(new Event("forme-session-change"));
    await navigate({ to: "/" });
  }

  return (
    <div className="admin-sidebar-bottom">
      <span className="admin-live-label">
        <span className="admin-status-dot" /> Store is live
      </span>
      <button className="admin-logout-button" type="button" onClick={signOut}>
        <LogOut size={15} /> Logout
      </button>
    </div>
  );
}
