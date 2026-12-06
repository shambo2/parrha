import { describe, expect, it } from "vitest";
import { GENERIC_MAIL_DOMAINS, parseStandInDomains } from "./standin";

describe("parseStandInDomains (DEMO_BRAND_DOMAINS)", () => {
  it("unset or empty -> no stand-ins", () => {
    expect(parseStandInDomains(undefined).size).toBe(0);
    expect(parseStandInDomains("").size).toBe(0);
    expect(parseStandInDomains("   ").size).toBe(0);
  });

  it("one pair and several pairs, normalized", () => {
    expect([...parseStandInDomains("br_lumen=Acme-Corp.test")]).toEqual([["acme-corp.test", "br_lumen"]]);
    expect([...parseStandInDomains(" br_lumen = acme-corp.test. , br_glow=mail.agency-one.test")]).toEqual([
      ["acme-corp.test", "br_lumen"],
      ["mail.agency-one.test", "br_glow"],
    ]);
  });

  it("rejects every generic mailbox provider and its subdomains", () => {
    for (const d of GENERIC_MAIL_DOMAINS) {
      expect(parseStandInDomains(`br_lumen=${d}`).size, d).toBe(0);
      expect(parseStandInDomains(`br_lumen=${d.toUpperCase()}`).size, d).toBe(0);
      expect(parseStandInDomains(`br_lumen=eu.${d}`).size, d).toBe(0);
    }
    // A generic entry does not take the valid one down with it.
    expect([...parseStandInDomains("br_lumen=gmail.com,br_lumen=acme-corp.test")]).toEqual([["acme-corp.test", "br_lumen"]]);
  });

  it("ignores junk", () => {
    for (const raw of ["br_lumen", "=acme.test", "br_lumen=", "br_lumen=localhost", "br_lumen=10.0.0.1", "br lumen=acme.test", "BR-LUMEN=acme.test", "br_lumen=a b.test", ",,,", "br_lumen=@acme.test"]) {
      expect(parseStandInDomains(raw).size, raw).toBe(0);
    }
  });

  it("first pair for a domain wins", () => {
    expect([...parseStandInDomains("br_lumen=acme.test,br_glow=acme.test")]).toEqual([["acme.test", "br_lumen"]]);
  });
});
