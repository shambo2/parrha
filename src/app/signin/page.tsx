import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandLockup, Card, Theme } from "@/components/ui";
import { SignInForm } from "@/components/auth/SignInForm";
import { isAuthEnabled, safeNextPath } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNextPath(one(sp.next));
  // Auth off: there is nothing to sign in to, so go straight on.
  if (!isAuthEnabled()) redirect(next);
  const linkFailed = one(sp.error) === "link";

  return (
    <Theme theme="auto" root className="flex justify-center px-4 pb-10 pt-[max(2.5rem,12vh)] sm:px-8">
      <main className="w-full max-w-md">
        <p className="mb-5 px-1">
          <BrandLockup size="lead" />
        </p>
        <Card tone="glass" padding="lg">
          <SignInForm next={next} linkFailed={linkFailed} />
        </Card>
      </main>
    </Theme>
  );
}
