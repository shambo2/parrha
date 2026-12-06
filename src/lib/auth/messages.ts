/**
 * Plain messages for Supabase Auth errors. The raw error text (e.g. "Failed to fetch") is never shown.
 * `field` says where the message goes and what gets focus: an input, or "form" (a form-level alert).
 */
export interface AuthErrorLike {
  name?: string;
  status?: number;
  code?: string;
  message?: string;
}

export type AuthErrorField = "email" | "password" | "form";

export interface AuthErrorView {
  message: string;
  field: AuthErrorField;
}

export const AUTH_MESSAGES = {
  network: "Could not reach the sign-in service. Try again.",
  credentials: "That email and password don't match.",
  exists: "That email already has an account. Sign in instead.",
  rateLimit: "Too many tries. Wait a minute and try again.",
  generic: "Sign-in failed. Try again.",
} as const;

export function authErrorView(err: AuthErrorLike | null | undefined): AuthErrorView {
  const code = err?.code ?? "";
  const status = err?.status;
  const name = err?.name ?? "";
  const msg = (err?.message ?? "").toLowerCase();
  if (name === "AuthRetryableFetchError" || status === 0 || name === "TypeError" || msg.includes("failed to fetch")) {
    return { message: AUTH_MESSAGES.network, field: "form" };
  }
  if (status === 429 || code.startsWith("over_") || msg.includes("rate limit")) {
    return { message: AUTH_MESSAGES.rateLimit, field: "form" };
  }
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) {
    return { message: AUTH_MESSAGES.credentials, field: "password" };
  }
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) {
    return { message: AUTH_MESSAGES.exists, field: "email" };
  }
  return { message: AUTH_MESSAGES.generic, field: "form" };
}
