import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const API_BASE_URL = (
  import.meta.env["VITE_API_URL"]?.trim() || "http://localhost:8081"
).replace(/\/+$/, "");

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
