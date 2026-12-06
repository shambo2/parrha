import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BrandLockup, Card, Theme } from "@/components/ui";
import { SignInForm } from "@/components/auth/SignInForm";
import { isAuthEnabled, safeNextPath } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type SearchParams = PageProps<"/signin">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads ?next= and ?error= (runtime data, so it sits inside Suspense). */
async function SignInBody({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNextPath(one(sp.next));
  // Sign-in off: there is nothing to sign in to, so go straight on.
  if (!isAuthEnabled()) redirect(next);
  return <SignInForm next={next} linkFailed={one(sp.error) === "link"} />;
}

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <Theme theme="auto" root className="flex justify-center px-4 pb-10 pt-[max(2.5rem,12vh)] sm:px-8">
      <main className="w-full max-w-md">
        <p className="mb-5 px-1">
          <BrandLockup size="lead" />
        </p>
        <Card tone="glass" padding="lg">
          <Suspense fallback={<div className="min-h-80" aria-hidden />}>
            <SignInBody searchParams={searchParams} />
          </Suspense>
        </Card>
      </main>
    </Theme>
  );
}
