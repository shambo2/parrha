/**
 * The bridge map: the route map drawn like the logo. Ember for paths that move or were answered,
 * a faint warm neutral for asked-only paths, no jade, and every ember stop >= 3:1 on the field.
 */
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { board, ember, graph, mapStatusColor, materials } from "@/components/ui";
import type { RouteStatus } from "@/lib/api/contracts";
import { MapLegend } from "./MapLegend";
import { edgeParticles, strokeFor, sweepOnChange } from "./graph-style";

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function over(fg: string, alpha: number, bg: string): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(ch(fg, i) * alpha + ch(bg, i) * (1 - alpha)).toString(16).padStart(2, "0")).join("");
}
/** The board field at each light's brightest point, plus the bare background. */
const fields = [board.bg, ...materials.board.fieldLights.map((l) => over(l.hex, l.alpha, board.bg))];

const ALL: RouteStatus[] = ["pending", "forwarded", "answered", "stalled", "rerouted"];

describe("bridge map", () => {
  it("has no jade anywhere on the map", () => {
    for (const s of ALL)
      for (const closed of [false, true])
        for (const kind of ["hop", "brand"] as const) expect(strokeFor(s, kind, closed).color).not.toBe(board.cat.jade);
    expect(Object.values(mapStatusColor)).not.toContain(board.cat.jade);
  });

  it("answered is solid ember with the logo's gradient, thicker than in flight; forwarded glows; pending is a faint warm neutral", () => {
    const ans = strokeFor("answered", "hop", false);
    const fwd = strokeFor("forwarded", "hop", false);
    const pen = strokeFor("pending", "hop", false);
    expect(ans).toMatchObject({ color: ember.mid, gradient: true, glow: false, dash: undefined, alpha: 1 });
    expect(fwd).toMatchObject({ color: ember.mid, gradient: false, glow: true });
    expect(ans.width).toBeGreaterThan(fwd.width);
    expect(pen.color).not.toBe(ember.mid);
    expect(pen.alpha).toBeLessThan(1);
    expect(pen.width).toBeLessThan(fwd.width);
    expect(graph.edge.answered.gradient).toEqual([ember.light, ember.mid, ember.deep]);
  });

  it("every ember stop and the faint pending line hold 3:1 on the field at their alpha", () => {
    for (const bg of fields) {
      for (const stop of [ember.light, ember.mid, ember.deep]) expect(contrast(stop, bg), `${stop} on ${bg}`).toBeGreaterThanOrEqual(3);
      const p = graph.edge.pending;
      expect(contrast(over(p.color, p.alpha, bg), bg), `pending on ${bg}`).toBeGreaterThanOrEqual(3);
      expect(contrast(graph.edge.particle.color, bg)).toBeGreaterThanOrEqual(3);
    }
  });

  it("the legend's Answered sample is ember", () => {
    const out = renderToStaticMarkup(h(MapLegend, { statuses: ["answered"] }));
    expect(out).toContain(`stroke="${ember.mid}"`);
  });
});

describe("map motion", () => {
  it("forwarded dots are big, near-white ember in a light-ember halo, calm, and read on the ember line", () => {
    const p = graph.edge.particle;
    expect(p.width).toBeGreaterThanOrEqual(5);
    expect(p.width).toBeLessThanOrEqual(6);
    expect(p.width).toBeGreaterThan(strokeFor("forwarded", "hop", false).width / 2);
    expect(p.halo.width).toBeGreaterThan(p.width);
    expect(p.halo.color).toBe(ember.light);
    expect(p.dur).toBeGreaterThanOrEqual(1800);
    // The core stands apart from the line it rides on, and from every field.
    expect(contrast(p.color, ember.mid)).toBeGreaterThanOrEqual(1.8);
    for (const bg of fields) expect(contrast(p.color, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("the answered sweep runs you to brand in about 900-1500 ms over a 2-3 hop route, near-white like the dots", () => {
    const s = graph.edge.sweep;
    expect(s.color).toBe(graph.edge.particle.color);
    expect(s.softColor).toBe(ember.light);
    expect(2 * s.segment).toBeGreaterThanOrEqual(600);
    expect(3 * s.segment).toBeLessThanOrEqual(1500);
    expect(s.minWidth).toBeGreaterThanOrEqual(6);
    expect(s.minSoftWidth).toBeGreaterThanOrEqual(12);
    expect(s.softAlpha).toBeGreaterThanOrEqual(0.6);
    expect(s.length).toBeGreaterThan(0);
    expect(s.length).toBeLessThan(1);
  });

  it("dots only on an open forwarded hop, never with reduced motion", () => {
    expect(edgeParticles("forwarded", "hop", false, false)).toBe(true);
    expect(edgeParticles("forwarded", "hop", false, true)).toBe(false);
    expect(edgeParticles("forwarded", "hop", true, false)).toBe(false);
    expect(edgeParticles("forwarded", "brand", false, false)).toBe(false);
    for (const s of ["pending", "answered", "stalled", "rerouted"] as const) expect(edgeParticles(s, "hop", false, false)).toBe(false);
  });

  it("the sweep fires only on the change to answered, never with reduced motion or on an already-answered line", () => {
    expect(sweepOnChange("forwarded", "answered", false)).toBe(true);
    expect(sweepOnChange("pending", "answered", false)).toBe(true);
    expect(sweepOnChange("forwarded", "answered", true)).toBe(false);
    expect(sweepOnChange("answered", "answered", false)).toBe(false);
    expect(sweepOnChange("forwarded", "stalled", false)).toBe(false);
  });

  it("pending, stalled and rerouted lines are unchanged", () => {
    expect(strokeFor("pending", "hop", false)).toMatchObject({ width: 4, alpha: 0.6, dash: undefined, glow: false });
    expect(strokeFor("stalled", "hop", false)).toMatchObject({ width: 4, dash: "10 8" });
    expect(strokeFor("rerouted", "hop", false)).toMatchObject({ width: 2.5, alpha: 0.6, dash: "2 8" });
  });
});
