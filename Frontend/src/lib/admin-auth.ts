import { redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/session";

/** Client-side navigation guard; protected API routes also verify the signed token. */
export function requireAdminSession() {
  if (typeof window === "undefined") return;
  if (getSession("admin")) return;
  throw redirect({ to: "/account" });
}
