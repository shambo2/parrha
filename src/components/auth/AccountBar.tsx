"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { getSupabaseBrowserClient } from "@/lib/auth/browser";
import { SIGNIN_PATH, isAuthEnabled, isGatedPath } from "@/lib/auth/config";

/**
 * Signed-in email and "Sign out", pinned small to the bottom-left of creator pages.
 * Renders nothing when auth is off or on judges' / public pages, so the demo layout is unchanged.
 */
export function AccountBar() {
  const pathname = usePathname();
  const router = useRouter();
  const show = isAuthEnabled() && isGatedPath(pathname ?? "");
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

  return (
    <div
      data-testid="account-bar"
      className="plate-strong fixed bottom-3 left-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full py-1 pl-3.5 pr-1 text-micro text-ink-muted"
    >
      <span className="truncate" title={email}>
        Signed in as <span className="font-semibold text-ink">{name}</span>
      </span>
      <Button variant="ghost" size="sm" onClick={signOut} loading={busy} loadingLabel="Signing out">
        Sign out
      </Button>
    </div>
  );
}
