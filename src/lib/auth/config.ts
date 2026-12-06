/**
 * Creator sign-in (Supabase Auth, identity only; data stays in SQLite).
 *
 * Auth is ON only when both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
 * When either is empty, every page behaves exactly as before (CI, e2e, offline demo).
 * Pure functions here: safe to import from the proxy, server and client code.
 */

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface SupabaseEnv {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
}

/** Literal process.env reads so Next inlines the NEXT_PUBLIC_ values into the client bundle. */
function defaultEnv(): SupabaseEnv {
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

/** The Supabase project settings, or null when auth is off. */
export function supabaseConfig(env: SupabaseEnv = defaultEnv()): SupabaseConfig | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isAuthEnabled(env: SupabaseEnv = defaultEnv()): boolean {
  return supabaseConfig(env) !== null;
}

export const SIGNIN_PATH = "/signin";
export const AUTH_CALLBACK_PATH = "/auth/callback";

/** Creator pages that need a signed-in user when auth is on. */
const GATED_EXACT = new Set(["/"]);
const GATED_PREFIXES = ["/check/", "/connect", "/managers"];

/**
 * True for creator pages: `/`, `/check/[id]`, `/connect`, `/managers` (and their sub-paths).
 * Judges' phone pages (/join, /f, /a), /admin, /brief, /signin, /auth/*, /api/** and assets stay open.
 */
export function isGatedPath(pathname: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (GATED_EXACT.has(p)) return true;
  return GATED_PREFIXES.some((prefix) =>
    prefix.endsWith("/") ? p.startsWith(prefix) && p.length > prefix.length : p === prefix || p.startsWith(`${prefix}/`),
  );
}

const SITE_PROBE = "http://site.invalid";
const isUnder = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/**
 * Only same-site relative paths are allowed as a post-sign-in target; anything else goes to `/`.
 * Control characters and backslashes are refused outright: the URL parser drops tab/LF/CR, so
 * "/<tab>/evil.test" would otherwise become "//evil.test". The result is re-serialised from a parsed URL.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  if (/[\u0000-\u001F\u007F\\ ]/.test(next)) return "/";
  let u: URL;
  try {
    u = new URL(next, SITE_PROBE);
  } catch {
    return "/";
  }
  if (u.origin !== SITE_PROBE) return "/";
  // "/..//x" normalises to the protocol-relative "//x".
  if (u.pathname.startsWith("//")) return "/";
  if (isUnder(u.pathname, SIGNIN_PATH) || isUnder(u.pathname, AUTH_CALLBACK_PATH)) return "/";
  return `${u.pathname}${u.search}${u.hash}`;
}

/** "/signin?next=<path>" for a gated request. */
export function signinUrlFor(pathWithSearch: string): string {
  const next = safeNextPath(pathWithSearch);
  return next === "/" ? SIGNIN_PATH : `${SIGNIN_PATH}?next=${encodeURIComponent(next)}`;
}

/**
 * Theme for the account pill on a path, or null where it is hidden: everywhere but the gated
 * creator pages, and on the projector board (/check/*), where Sign out is not needed.
 * /managers is a dark ("board" theme) page; / and /connect follow the OS ("auto").
 */
export function accountBarTheme(pathname: string): "auto" | "board" | null {
  if (!isGatedPath(pathname) || pathname.startsWith("/check/")) return null;
  return pathname === "/managers" || pathname.startsWith("/managers/") ? "board" : "auto";
}
