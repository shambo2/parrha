import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SIGNIN_PATH, isGatedPath, safeNextPath, signinUrlFor, supabaseConfig } from "@/lib/auth/config";

/**
 * Creator sign-in gate (Supabase Auth). Does nothing when the Supabase env vars are unset.
 * When on: refreshes the session cookie, sends signed-out visitors of creator pages to
 * /signin?next=<path>, and sends signed-in visitors of /signin on to their target.
 * API routes, judges' phone pages, /admin, /brief and assets are never gated here.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const onSignin = pathname === SIGNIN_PATH;
  const cfg = supabaseConfig();
  if (!cfg) {
    // Sign-in off: /signin has nothing to do, so go straight to its target. Everything else passes.
    if (onSignin) return NextResponse.redirect(new URL(safeNextPath(request.nextUrl.searchParams.get("next")), request.url));
    return NextResponse.next();
  }

  const gated = isGatedPath(pathname);
  if (!gated && !onSignin) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  let signedIn = false;
  try {
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
  } catch {
    // Supabase unreachable: treat as signed out (the sign-in page shows the error).
    signedIn = false;
  }

  const redirectTo = (target: string) => {
    const res = NextResponse.redirect(new URL(target, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  if (gated && !signedIn) return redirectTo(signinUrlFor(`${pathname}${search}`));
  if (onSignin && signedIn) return redirectTo(safeNextPath(request.nextUrl.searchParams.get("next")));
  return response;
}

export const config = {
  // Skip API routes and Next internals only. Other files pass straight through in code (never gated),
  // so a gated prefix with a file extension ("/check/x.json") still meets the gate.
  matcher: ["/((?!api/|_next/static|_next/image).*)"],
};
