"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { getSupabaseBrowserClient } from "@/lib/auth/browser";
import { SIGNIN_PATH, accountBarTheme, isAuthEnabled } from "@/lib/auth/config";

/**
 * Signed-in name and "Sign out", small at the top-right of the start, connect and managers pages.
 * Absolute, not fixed: it scrolls away with the page so it never sits over content.
 * Renders nothing when auth is off, on the board, or on judges' / public pages.
 */
export function AccountBar() {
  const pathname = usePathname();
  const router = useRouter();
  const theme = accountBarTheme(pathname ?? "");
  const show = isAuthEnabled() && theme !== null;
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let alive = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (alive) setEmail(data.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setEmail(session?.user?.email ?? null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [show]);

  if (!show || !email) return null;
  const name = email.split("@")[0] || email;

  async function signOut() {
    setBusy(true);
    try {
      await getSupabaseBrowserClient()?.auth.signOut();
    } finally {
      setBusy(false);
      router.replace(SIGNIN_PATH);
      router.refresh();
    }
  }

  // Below sm the pill sits in normal flow above the page (right-aligned), so it never covers the
  // page header; from sm up it floats at the top-right. Text stays at the light-theme micro size
  // (14px) even on the dark board theme, whose micro size is larger.
  return (
    <div className="flex justify-end px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:contents">
      <div
        data-testid="account-bar"
        data-theme={theme ?? undefined}
        className="plate-strong z-40 mb-2 flex max-w-full items-center gap-1 rounded-full py-1 pl-3.5 pr-1 text-[0.875rem]! leading-tight text-ink-muted sm:absolute sm:right-[max(0.75rem,env(safe-area-inset-right))] sm:top-[max(0.75rem,env(safe-area-inset-top))] sm:mb-0 sm:max-w-[calc(100vw-1.5rem)]"
      >
        <span className="truncate">
          Signed in as <span className="font-semibold text-ink">{name}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={signOut} loading={busy} loadingLabel="Signing out" className="text-[0.875rem]! max-sm:h-11">
          Sign out
        </Button>
      </div>
    </div>
  );
}
