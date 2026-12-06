"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@/components/ui";
import { getSupabaseBrowserClient } from "@/lib/auth/browser";
import { AUTH_CALLBACK_PATH } from "@/lib/auth/config";

type Mode = "signin" | "signup";

const COPY: Record<Mode, { title: string; submit: string; busy: string; switchText: string; switchTo: string }> = {
  signin: { title: "Sign in", submit: "Sign in", busy: "Signing in", switchText: "New here?", switchTo: "Create an account" },
  signup: { title: "Create an account", submit: "Create account", busy: "Creating account", switchText: "Have an account?", switchTo: "Sign in" },
};

/** One form, two modes: sign in (default) or create an account. Email + password only. */
export function SignInForm({ next, linkFailed }: { next: string; linkFailed?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkFailed ? "That link did not work. Sign in with your email and password." : null);
  const [notice, setNotice] = useState<string | null>(null);
  const copy = COPY[mode];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace(next);
      return;
    }
    if (!email.trim() || password.length < 6) {
      setError("Enter your email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) {
          setError(err.message || "Sign-in failed. Check your email and password.");
          return;
        }
      } else {
        const redirect = `${window.location.origin}${AUTH_CALLBACK_PATH}?next=${encodeURIComponent(next)}`;
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirect },
        });
        if (err) {
          setError(err.message || "Could not create the account.");
          return;
        }
        if (!data.session) {
          setNotice("Check your inbox and open the link we sent to confirm your email. Then sign in here.");
          setMode("signin");
          return;
        }
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Could not reach the sign-in service. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <h1 className="font-serif text-display font-normal leading-tight">{copy.title}</h1>
      <TextField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={busy}
        autoFocus
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete={mode === "signin" ? "current-password" : "new-password"}
        hint={mode === "signup" ? "At least 6 characters." : undefined}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={busy}
      />
      {error ? (
        <p role="alert" className="text-caption font-medium text-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-caption text-ink">
          {notice}
        </p>
      ) : null}
      <Button type="submit" size="tap" iconEnd="arrowRight" loading={busy} loadingLabel={copy.busy}>
        {copy.submit}
      </Button>
      <p className="-mb-2 text-center text-caption text-ink-muted">
        {copy.switchText}{" "}
        <button
          type="button"
          className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
          }}
          disabled={busy}
        >
          {copy.switchTo}
        </button>
      </p>
    </form>
  );
}
