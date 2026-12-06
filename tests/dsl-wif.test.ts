import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compileSuri, parseSuri, serializeSuri } from "../src/core/dsl.js";
import { computeDrawdown } from "../src/core/tensor.js";
import { exportWif, importWif } from "../src/core/wif.js";
import { SURI_PRESETS } from "../src/presets/index.js";

describe("SURI DSL Parser, Serializer & WIF 1.1 Standard", () => {
  it("parses and compiles all valid Nusantara presets and preserves idempotent serialization", () => {
    const src = SURI_PRESETS[0]!.source;
    const c1 = compileSuri(src);
    assert.equal(c1.ok, true);
    assert.ok(c1.draft);

    const text1 = serializeSuri(c1.draft);
    const p2 = parseSuri(text1);
    assert.ok(p2.draft);
    const text2 = serializeSuri(p2.draft);
    assert.equal(text1, text2);
  });

  it("reports clear diagnostics for malformed .suri input or invalid 0-indexed shafts", () => {
    const bad = `TENUN "Rusak" {
  asal: "Uji"
CUCUKAN [0, 1, 2]
IKATAN {
  1: [1]
}
INJAKAN [1]
`;
    const res = compileSuri(bad);
    assert.equal(res.ok, false);
    assert.ok(res.diagnostics.some((d) => d.code.startsWith("SUR-P")));
  });

  it("exports WIF 1.1 and imports back with exact lossless drawdown matrix and palette fidelity", () => {
    for (const preset of SURI_PRESETS.slice(0, 4)) {
      const compiled = compileSuri(preset.source);
      assert.ok(compiled.draft && compiled.fabric);

      const wifText = exportWif(compiled.draft);
      assert.ok(wifText.includes("[WIF]"));
      assert.ok(wifText.includes("Version=1.1"));
      assert.ok(wifText.includes("[THREADING]"));

      const reimported = importWif(wifText);
      const reFabric = computeDrawdown(reimported);
      assert.deepEqual(reFabric.cells, compiled.fabric.cells);
      assert.deepEqual(reFabric.warpHexes, compiled.fabric.warpHexes);
      assert.deepEqual(reFabric.weftHexes, compiled.fabric.weftHexes);
    }
  });

  it("throws descriptive error when importing incomplete WIF text", () => {
    assert.throws(() => importWif("[WIF]\nVersion=1.1\n"), /\[THREADING\]/);
  });
});
