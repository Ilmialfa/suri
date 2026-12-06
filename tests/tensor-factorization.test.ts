import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { classifyLoom, computeDrawdown, factorizeFabric, tileMatrix } from "../src/core/tensor.js";
import { WeaveDraft } from "../src/core/types.js";

function makeBaseDraft(
  threading: number[],
  tieUp: number[][],
  treadling: number[],
): WeaveDraft {
  return {
    title: "Uji",
    origin: "Nusantara",
    category: "Tenun",
    maxFloat: 4,
    epi: 24,
    ppi: 24,
    warpTex: 30,
    weftTex: 30,
    palette: [
      { id: "a", name: "Tarum", hex: "#1D3557" },
      { id: "b", name: "Kapas", hex: "#F2EDE2" },
    ],
    threading,
    tieUp,
    treadling,
    warpColors: ["a"],
    weftColors: ["b"],
  };
}

describe("Boolean Tensor Engine & Reverse Matrix Factorization", () => {
  it("computes plain weave 1/1 and factorizes back to minimal 2 shafts x 2 treadles", () => {
    const matrix = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 0, 1, 0],
      [0, 1, 0, 1],
    ];
    const fact = factorizeFabric(matrix);
    assert.equal(fact.shaftCount, 2);
    assert.equal(fact.treadleCount, 2);
    assert.equal(fact.loomClass, "4-shaft");

    const rebuilt = computeDrawdown(makeBaseDraft(fact.threading, fact.tieUp, fact.treadling));
    assert.deepEqual(rebuilt.cells, matrix);
  });

  it("factorizes 2/2 twill cleanly to 4 shafts and classifies loom classes accurately", () => {
    const twill = [
      [1, 1, 0, 0, 1, 1, 0, 0],
      [0, 1, 1, 0, 0, 1, 1, 0],
      [0, 0, 1, 1, 0, 0, 1, 1],
      [1, 0, 0, 1, 1, 0, 0, 1],
    ];
    const fact = factorizeFabric(twill);
    assert.equal(fact.shaftCount, 4);
    assert.equal(fact.treadleCount, 4);
    assert.equal(classifyLoom(4), "4-shaft");
    assert.equal(classifyLoom(8), "8-shaft");
    assert.equal(classifyLoom(9), "songket-lidi");
  });

  it("guarantees exact lossless round-trip computeDrawdown(factorizeFabric(M)) === M on arbitrary binary matrices", () => {
    const complexMatrix: number[][] = [];
    for (let r = 0; r < 10; r += 1) {
      const row: number[] = [];
      for (let c = 0; c < 12; c += 1) {
        row.push(((r * 3 + c * 5 + (r & c)) % 3) === 0 ? 1 : 0);
      }
      complexMatrix.push(row);
    }

    const fact = factorizeFabric(complexMatrix);
    assert.ok(fact.shaftCount <= 12);
    assert.ok(fact.treadleCount <= 10);
    const rebuilt = computeDrawdown(makeBaseDraft(fact.threading, fact.tieUp, fact.treadling));
    assert.deepEqual(rebuilt.cells, complexMatrix);
  });

  it("handles empty 0x0 matrices and tiling cleanly", () => {
    const emptyFact = factorizeFabric([]);
    assert.equal(emptyFact.shaftCount, 1);
    assert.deepEqual(emptyFact.threading, []);

    const tiled = tileMatrix(
      [
        [1, 0],
        [0, 1],
      ],
      2,
      2,
    );
    assert.equal(tiled.length, 4);
    assert.equal(tiled[0]?.length, 4);
    assert.deepEqual(tiled[2], [1, 0, 1, 0]);
  });
});
