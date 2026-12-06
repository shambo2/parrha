/**
 * QA edge cases for the post-sign-in redirect target and the gate.
 * The real check: whatever safeNextPath returns, a browser (WHATWG URL parser) resolving it
 * against our origin must stay on our origin, and must not land back on /signin with a loop.
 */
import { describe, expect, it } from "vitest";
import { isGatedPath, safeNextPath, signinUrlFor } from "./config";

const BASE = "https://app.test/signin?next=x";
const ORIGIN = new URL(BASE).origin;

const HOSTILE = [
  "//evil.test",
  "/\\evil.test",
  "\\\\evil.test",
  "/\\/evil.test",
  "https://evil.test/",
  "HTTPS://evil.test/",
  "http:evil.test",
  "javascript:alert(1)",
  "JavaScript:alert(1)",
  "data:text/html,x",
  " //evil.test",
  // WHATWG URL strips ASCII tab / LF / CR anywhere in the input, so these become //evil.test.
  "/\t/evil.test",
  "/\n/evil.test",
  "/\r/evil.test",
  "/\r\n/evil.test",
  "/\t\\evil.test",
  "\t//evil.test",
  // Leading C0 control / space is trimmed by the URL parser too.
  "\u0000//evil.test",
];

describe("safeNextPath never leaves the site", () => {
  it.each(HOSTILE)("%j resolves on our origin", (input) => {
    const out = safeNextPath(input);
    expect(out.startsWith("/")).toBe(true);
    expect(new URL(out, BASE).origin).toBe(ORIGIN);
  });

  it.each(HOSTILE)("signinUrlFor(%j) carries no off-site next", (input) => {
    const url = new URL(signinUrlFor(input), BASE);
    expect(url.origin).toBe(ORIGIN);
    expect(url.pathname).toBe("/signin");
    const next = url.searchParams.get("next");
    if (next !== null) expect(new URL(safeNextPath(next), BASE).origin).toBe(ORIGIN);
  });
});

describe("safeNextPath keeps encoded look-alikes as harmless same-site paths", () => {
  it.each(["/%2F%2Fevil.test", "/%5Cevil.test", "/%5C%5Cevil.test", "/javascript:alert(1)", "/..//evil.test"])(
    "%j stays on our origin",
    (input) => {
      expect(new URL(safeNextPath(input), BASE).origin).toBe(ORIGIN);
    },
  );
});

describe("safeNextPath does not loop back to sign-in", () => {
  it.each(["/signin", "/signin/", "/signin?next=%2Fconnect", "/signin#x", "/auth/callback?code=1", "/auth/callback"])(
    "%j falls back to /",
    (input) => {
      expect(safeNextPath(input)).toBe("/");
    },
  );
  it("signinUrlFor never nests a sign-in target", () => {
    expect(signinUrlFor("/signin?next=%2Fcheck%2Fx")).toBe("/signin");
  });
  it("keeps query and hash of a normal target", () => {
    expect(safeNextPath("/check/chk_1?tab=brief#r2")).toBe("/check/chk_1?tab=brief#r2");
  });
});

describe("isGatedPath edge cases", () => {
  it.each(["/check/chk_1/brief", "/connect/gmail", "/managers/"])("gates %s", (p) => {
    expect(isGatedPath(p)).toBe(true);
  });
  it.each(["/checkout", "/check", "/check/", "/connector", "/api/check/x", "/_next/static/x.js", "/favicon.ico"])(
    "leaves %s open",
    (p) => {
      expect(isGatedPath(p)).toBe(false);
    },
  );
});
