import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, connection, type NextRequest } from "next/server";
import { SIGNIN_PATH, safeNextPath, supabaseConfig } from "@/lib/auth/config";

/**
 * Email-link flows (confirm sign-up, magic link): Supabase sends the user here with ?code=.
 * Exchange it for a cookie session, then go to ?next= (same-site paths only).
 * 404 when auth is off.
 */
export async function GET(request: NextRequest) {
  await connection(); // always per request, never prerendered
  const cfg = supabaseConfig();
  if (!cfg) return new NextResponse("Not found", { status: 404 });

  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  if (!code) return NextResponse.redirect(new URL(`${SIGNIN_PATH}?error=link`, request.url));

  const store = await cookies();
  const supabase = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => store.set(name, value, options));
      },
    },
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL(`${SIGNIN_PATH}?error=link`, request.url));
  const res = NextResponse.redirect(new URL(next, request.url));
  res.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  return res;
}
