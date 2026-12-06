// Demo stand-in domains for the Gmail / Calendar import (DEMO_BRAND_DOMAINS). Pure functions.
//
// The seeded brands use .example domains, so a real inbox never matches them. For the live
// demo the presenter can map one real domain they have emails or meetings with to a seeded
// brand: `DEMO_BRAND_DOMAINS=br_lumen=realdomain.com` (comma-separated pairs allowed). The real
// domain is only used to match; on screen and in stored evidence the brand shows its own
// seeded name and domain plus the label "(demo stand-in)".
import { normalizeDomain } from "./domains";

export const STAND_IN_LABEL = "(demo stand-in)";

/** Shared mailbox providers: everyone has mail from them, so they can never stand in for a brand. */
export const GENERIC_MAIL_DOMAINS: ReadonlySet<string> = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
]);

function isGeneric(domain: string): boolean {
  for (const g of GENERIC_MAIL_DOMAINS) if (domain === g || domain.endsWith(`.${g}`)) return true;
  return false;
}

const BRAND_ID = /^[a-z0-9_]{1,64}$/;

/**
 * `"br_lumen=acme.com, br_x=foo.org"` -> Map(acme.com -> br_lumen, foo.org -> br_x).
 * Invalid pairs, bad domains and generic mailbox providers are dropped silently (nothing is
 * logged: the value is the presenter's real contact domain). The first pair for a domain wins.
 */
export function parseStandInDomains(raw: string | undefined | null): Map<string, string> {
  const out = new Map<string, string>();
  if (!raw) return out;
  for (const part of raw.slice(0, 2000).split(",")) {
    const i = part.indexOf("=");
    if (i <= 0) continue;
    const brandId = part.slice(0, i).trim();
    const domain = normalizeDomain(part.slice(i + 1));
    if (!BRAND_ID.test(brandId) || !domain || isGeneric(domain) || out.has(domain)) continue;
    out.set(domain, brandId);
  }
  return out;
}
