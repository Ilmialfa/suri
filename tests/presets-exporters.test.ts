import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compileSuri } from "../src/core/dsl.js";
import { exportMillimeterCardHtml } from "../src/core/exporters/millimeter-card.js";
import { SURI_PRESETS } from "../src/presets/index.js";

describe("Nusantara Presets & A4 Millimeter Card Exporter", () => {
  it("verifies all 5 Nusantara presets match expected physical weaveability status and repair passes", () => {
    assert.equal(SURI_PRESETS.length, 5);
    for (const preset of SURI_PRESETS) {
      const res = compileSuri(preset.source);
      assert.ok(res.draft && res.fabric && res.weaveability, `Failed compile for ${preset.id}`);
      assert.equal(
        res.weaveability.status,
        preset.expectedStatus,
        `Status mismatch on ${preset.id}: got ${res.weaveability.status}`,
      );
      if (preset.fixedSource) {
        const fixed = compileSuri(preset.fixedSource);
        assert.equal(fixed.ok, true);
        assert.equal(fixed.weaveability?.status, "AMAN");
      }
    }
  });

  it("generates standalone 1-page A4 ATBM millimeter work card with SVG & grammage table", () => {
    const res = compileSuri(SURI_PRESETS[0]!.source);
    assert.ok(res.draft && res.fabric && res.weaveability);
    const html = exportMillimeterCardHtml(res.draft, res.fabric, res.weaveability, 110, 200);
    assert.ok(html.includes("@page { size: A4 portrait"));
    assert.ok(html.includes("<svg"));
    assert.ok(html.includes("Songket Siak: Pucuk Rebung"));
    assert.ok(html.includes("Total Perkiraan Benang"));
  });
});
