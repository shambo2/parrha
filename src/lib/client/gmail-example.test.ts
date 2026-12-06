import { describe, expect, it } from "vitest";
import { CalendarImportSchema, GmailImportSchema } from "@/lib/api/contracts";
import { buildSeedData } from "@/lib/db/seed-data";
import {
  GMAIL_EXAMPLE,
  calendarHeadline,
  calendarSummaryLine,
  gmailBrandLine,
  gmailHeadline,
  gmailSummaryLine,
} from "./connect";

describe("GMAIL_EXAMPLE (Show an example on the Gmail and Calendar card)", () => {
  it("matches the import schemas the real result view renders", () => {
    expect(GmailImportSchema.parse(GMAIL_EXAMPLE.lastImport)).toEqual(GMAIL_EXAMPLE.lastImport);
    expect(CalendarImportSchema.parse(GMAIL_EXAMPLE.calendarImport)).toEqual(GMAIL_EXAMPLE.calendarImport);
  });

  it("uses the seeded brand ids, names and domains", () => {
    const seeded = new Map(buildSeedData().brands.map((b) => [b.id, b]));
    for (const b of [...GMAIL_EXAMPLE.lastImport.brands, ...GMAIL_EXAMPLE.calendarImport.brands]) {
      const s = seeded.get(b.brandId);
      expect(s, b.brandId).toBeDefined();
      expect(b.name).toBe(s!.name);
      expect(b.domain).toBe(s!.domain);
      expect(b.domain).toMatch(/\.example$/);
    }
  });

  it("reads as a normal import result: Lumen 3 emails, Glow 2, Calendar 2 meetings with Lumen", () => {
    const mail = GMAIL_EXAMPLE.lastImport;
    const cal = GMAIL_EXAMPLE.calendarImport;
    expect(gmailHeadline(mail)).toBe("From your Gmail: you've emailed with 2 brands in the network.");
    expect(mail.brands.map(gmailBrandLine).map((l) => `${l.name}: ${l.detail}`)).toEqual([
      "Lumen Skincare: 3 emails · last Nov 28, 2026",
      "Glow Agency: 2 emails · last Nov 12, 2026",
    ]);
    expect(calendarHeadline(cal)).toBe("From your Calendar: 2 meetings with Lumen Skincare, last on Nov 28, 2026.");
    // No "sample" wording anywhere in what the result view shows (the presenter says it aloud).
    const shown = [gmailHeadline(mail), gmailSummaryLine(mail), calendarHeadline(cal), calendarSummaryLine(cal), ...mail.brands.map((b) => gmailBrandLine(b).name)];
    for (const line of shown) expect(line).not.toMatch(/sample|example|invented|demo/i);
  });
});
