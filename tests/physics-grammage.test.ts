import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeWeaveability, estimateYarnGrammage } from "../src/core/physics.js";

describe("Physical Float Analyzer & Yarn Grammage Calculator", () => {
  it("passes balanced 2/2 twill with max float 2 and 50% interlacement", () => {
    const twill = [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ];
    const report = analyzeWeaveability(twill, 4);
    assert.equal(report.status, "AMAN");
    assert.equal(report.maxWarpFloat, 2);
    assert.equal(report.maxWeftFloat, 2);
    assert.equal(report.interlacementPercent, 50);
    assert.equal(report.unboundThreads.length, 0);
    assert.equal(report.floatDefects.length, 0);
  });

  it("detects cyclic wrap-around float defect crossing repeat boundary", () => {
    // Baris 0: [1, 1, 0, 0, 1, 1] -> di dalam pengulangan menjadi 4x '1' berurutan!
    const wrapMatrix = [
      [1, 1, 0, 1, 1, 1],
      [0, 1, 0, 1, 0, 1],
      [1, 0, 1, 0, 1, 0],
      [0, 1, 0, 1, 0, 1],
    ];
    const report = analyzeWeaveability(wrapMatrix, 3);
    assert.equal(report.status, "PERINGATAN");
    assert.ok(report.maxWeftFloat >= 5);
    assert.ok(report.floatDefects.some((f) => f.axis === "pakan" && f.length === 5));
  });

  it("flags completely unbound warp and weft threads as CACAT", () => {
    const broken = [
      [1, 0, 1, 0],
      [1, 1, 0, 1],
      [1, 0, 1, 0],
      [1, 1, 0, 1],
    ];
    const report = analyzeWeaveability(broken, 5);
    assert.equal(report.status, "CACAT");
    assert.ok(report.unboundThreads.some((u) => u.axis === "lungsin" && u.index === 1));
  });

  it("computes accurate warp/weft yarn meters and gram weights", () => {
    const gram = estimateYarnGrammage({
      widthCm: 110,
      lengthCm: 200,
      epi: 24,
      ppi: 24,
      warpTex: 30,
      weftTex: 40,
    });
    assert.ok(gram.warpEndsTotal > 1000);
    assert.ok(gram.warpMeters > 2000);
    assert.equal(gram.totalGrams, gram.warpGrams + gram.weftGrams);
    assert.ok(gram.totalGrams > 150);
  });
});
