import { redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/session";

/** Client-side navigation guard. Account data shown here is stored in this browser. */
export function requireCustomerSession() {
  if (typeof window === "undefined") return;
  if (getSession("customer")) return;
  throw redirect({ to: "/account" });
}
