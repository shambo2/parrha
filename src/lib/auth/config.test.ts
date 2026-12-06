import { describe, expect, it } from "vitest";
import { accountBarTheme, isAuthEnabled, isGatedPath, safeNextPath, signinUrlFor, supabaseConfig } from "./config";

describe("isAuthEnabled", () => {
  it("is off when both vars are missing", () => {
    expect(isAuthEnabled({})).toBe(false);
  });
  it("is off when only one var is set", () => {
    expect(isAuthEnabled({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.test" })).toBe(false);
    expect(isAuthEnabled({ NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" })).toBe(false);
  });
  it("is off when values are empty or blank", () => {
    expect(isAuthEnabled({ NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" })).toBe(false);
    expect(isAuthEnabled({ NEXT_PUBLIC_SUPABASE_URL: "  ", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" })).toBe(false);
  });
  it("is on when both are set, and trims them", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: " https://x.supabase.test ", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon " };
    expect(isAuthEnabled(env)).toBe(true);
    expect(supabaseConfig(env)).toEqual({ url: "https://x.supabase.test", anonKey: "anon" });
  });
});

describe("isGatedPath", () => {
  it.each(["/", "/check/chk_1", "/check/chk_1/", "/connect", "/connect/", "/managers", "/managers/x"])("gates %s", (p) => {
    expect(isGatedPath(p)).toBe(true);
  });
  it.each([
    "/join",
    "/f/tok_abc",
    "/a/tok_abc",
    "/admin",
    "/brief/chk_1",
    "/signin",
    "/auth/callback",
    "/api/checks",
    "/api/connect/gmail/start",
    "/icon.svg",
    "/apple-icon.png",
    "/brand/mark-light.svg",
    "/check",
    "/connected",
    "/managersx",
    "/dev/ui",
  ])("leaves %s open", (p) => {
    expect(isGatedPath(p)).toBe(false);
  });
});

describe("safeNextPath / signinUrlFor", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/check/chk_1?x=1")).toBe("/check/chk_1?x=1");
  });
  it.each([null, undefined, "", "https://evil.test/", "//evil.test", "/\\evil.test", "check", "/signin?next=/", "/auth/callback", "/\t/evil.test", "/\n/evil.test", "/\r\n/evil.test", "/\t\\evil.test", "/ /evil.test", "/..//evil.test"])(
    "falls back to / for %s",
    (n) => {
      expect(safeNextPath(n)).toBe("/");
    },
  );
  it("builds the sign-in URL", () => {
    expect(signinUrlFor("/")).toBe("/signin");
    expect(signinUrlFor("/check/chk_1")).toBe("/signin?next=%2Fcheck%2Fchk_1");
  });
});

describe("accountBarTheme", () => {
  it("shows on the start, connect and managers pages with their theme", () => {
    expect(accountBarTheme("/")).toBe("auto");
    expect(accountBarTheme("/connect")).toBe("auto");
    expect(accountBarTheme("/managers")).toBe("board");
  });
  it.each(["/check/chk_1", "/join", "/f/tok", "/a/tok", "/admin", "/brief/chk_1", "/signin"])("hides on %s", (p) => {
    expect(accountBarTheme(p)).toBeNull();
  });
});
