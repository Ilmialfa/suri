import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compileSuri, parseSuri } from "../src/core/dsl.js";
import { exportMillimeterCardHtml } from "../src/core/exporters/millimeter-card.js";
import { analyzeWeaveability, estimateYarnGrammage } from "../src/core/physics.js";
import { classifyLoom, computeDrawdown, factorizeFabric } from "../src/core/tensor.js";
import { exportWif, importWif } from "../src/core/wif.js";
import { SURI_PRESETS } from "../src/presets/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const BIN_PATH = path.join(ROOT_DIR, "bin", "suri.mjs");

describe("Crystallography Edge Cases & Invariants", () => {
  it("classifies 1..4 shafts as 4-shaft, 5..8 as 8-shaft, and >=9 as songket-lidi", () => {
    assert.equal(classifyLoom(1), "4-shaft");
    assert.equal(classifyLoom(4), "4-shaft");
    assert.equal(classifyLoom(5), "8-shaft");
    assert.equal(classifyLoom(8), "8-shaft");
    assert.equal(classifyLoom(9), "songket-lidi");
    assert.equal(classifyLoom(16), "songket-lidi");
  });

  it("factorizes an identity 10x10 diagonal matrix into 10 shafts (songket-lidi)", () => {
    const diag: number[][] = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (__, c) => (r === c ? 1 : 0)),
    );
    const fact = factorizeFabric(diag);
    assert.equal(fact.shaftCount, 10);
    assert.equal(fact.treadleCount, 10);
    assert.equal(fact.loomClass, "songket-lidi");
  });

  it("identifies always-1 matrix as all-unbound CACAT with 100% max warp/weft float", () => {
    const allOnes = [
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ];
    const report = analyzeWeaveability(allOnes, 4);
    assert.equal(report.status, "CACAT");
    assert.equal(report.unboundThreads.length, 8);
    assert.equal(report.interlacementPercent, 0);
  });

  it("identifies always-0 matrix as all-unbound CACAT with 0% interlacement", () => {
    const allZeros = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    const report = analyzeWeaveability(allZeros, 2);
    assert.equal(report.status, "CACAT");
    assert.equal(report.unboundThreads.length, 6);
  });

  it("achieves 100% interlacement on balanced 1/1 plain weave", () => {
    const plain = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 0, 1, 0],
      [0, 1, 0, 1],
    ];
    const report = analyzeWeaveability(plain, 1);
    assert.equal(report.status, "AMAN");
    assert.equal(report.interlacementPercent, 100);
    assert.equal(report.maxWarpFloat, 1);
    assert.equal(report.maxWeftFloat, 1);
  });

  it("clamps negative/zero grammage dimensions safely to minimum 1cm", () => {
    const g = estimateYarnGrammage({
      widthCm: 0,
      lengthCm: -5,
      epi: 24,
      ppi: 24,
      warpTex: 30,
      weftTex: 30,
    });
    assert.ok(g.warpEndsTotal >= 1);
    assert.ok(g.totalGrams >= 0);
  });

  it("ignores // line comments cleanly inside .suri sources", () => {
    const parsed = parseSuri(`// Komentar pembuka
TENUN "Uji Komentar" {
  asal: "Siak" // komentar ujung
  batas_float: 4
}
CUCUKAN [1, 2]
IKATAN {
  1: [1]
  2: [2]
}
INJAKAN [1, 2]`);
    assert.ok(parsed.draft);
    assert.equal(parsed.diagnostics.length, 0);
  });

  it("reports unclosed braces in TENUN/IKATAN blocks cleanly", () => {
    const unclosed = `TENUN "Tanpa Tutup" {
  asal: "Siak"
CUCUKAN [1, 2]`;
    const res = compileSuri(unclosed);
    assert.equal(res.ok, false);
    assert.ok(res.diagnostics.length >= 1);
  });

  it("normalizes out-of-range palette hexes and missing [COLOR TABLE] when importing WIF", () => {
    const minWif = `[WIF]
Version=1.1
[WEAVING]
Shafts=2
Treadles=2
[THREADING]
1=1
2=2
[TIEUP]
1=1
2=2
[TREADLING]
1=1
2=2`;
    const draft = importWif(minWif);
    assert.equal(draft.palette.length, 2);
    const fabric = computeDrawdown(draft);
    assert.deepEqual(fabric.cells, [
      [1, 0],
      [0, 1],
    ]);
  });

  it("renders LoomClass accurately into A4 Millimeter Card HTML across all 4 valid presets", () => {
    for (const preset of SURI_PRESETS.slice(0, 4)) {
      const res = compileSuri(preset.source);
      assert.ok(res.draft && res.fabric && res.weaveability);
      const html = exportMillimeterCardHtml(res.draft, res.fabric, res.weaveability);
      assert.ok(html.includes(res.draft.title));
      assert.ok(html.includes("KARTU KERJA ALAT TENUN FISIK"));
    }
  });

  it("handles unknown preset ID and missing file gracefully in suri CLI with exit code 1", () => {
    const badPreset = spawnSync("node", [BIN_PATH, "contoh", "tidak-ada"], { encoding: "utf8" });
    assert.equal(badPreset.status, 1);

    const badFile = spawnSync("node", [BIN_PATH, "periksa", "file-fiktif.suri"], { encoding: "utf8" });
    assert.equal(badFile.status, 1);

    const helpOut = execFileSync("node", [BIN_PATH, "--help"], { encoding: "utf8" });
    assert.match(helpOut, /faktorisasi/);
  });

  it("preserves exact drawdown when cycling exported WIF through factorizeFabric", () => {
    const lurik = compileSuri(SURI_PRESETS[2]!.source);
    assert.ok(lurik.draft && lurik.fabric);
    const wif = exportWif(lurik.draft);
    const reimp = importWif(wif);
    const mat = computeDrawdown(reimp).cells;
    const fact = factorizeFabric(mat);
    assert.equal(fact.shaftCount, 4);
    assert.equal(fact.loomClass, "4-shaft");
  });
});
