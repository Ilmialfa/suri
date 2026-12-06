import {
  FloatDefect,
  GrammageEstimate,
  GrammageParams,
  UnboundDefect,
  WeaveabilityReport,
} from "./types.js";

function scanCyclicRuns(
  seq: number[],
): {
  isUniform: boolean;
  uniformValue: number;
  maxRun: number;
  exceeding: Array<{ start: number; length: number; val: number }>;
  thresholdCheck: (len: number) => boolean;
} {
  const n = seq.length;
  if (n === 0) {
    return {
      isUniform: true,
      uniformValue: 0,
      maxRun: 0,
      exceeding: [],
      thresholdCheck: () => false,
    };
  }
  const first = seq[0]!;
  const isUniform = seq.every((v) => v === first);
  if (isUniform) {
    return {
      isUniform: true,
      uniformValue: first,
      maxRun: n,
      exceeding: [],
      thresholdCheck: () => false,
    };
  }

  // Temukan indeks awal transisi agar run yang melintasi batas akhir-awal terhitung utuh
  let startOffset = 0;
  for (let i = 0; i < n; i += 1) {
    const prev = seq[(i - 1 + n) % n]!;
    if (seq[i] !== prev) {
      startOffset = i;
      break;
    }
  }

  const runs: Array<{ start: number; length: number; val: number }> = [];
  let curVal = seq[startOffset]!;
  let curStart = startOffset;
  let curLen = 1;
  let maxRun = 1;

  for (let step = 1; step < n; step += 1) {
    const idx = (startOffset + step) % n;
    const v = seq[idx]!;
    if (v === curVal) {
      curLen += 1;
    } else {
      runs.push({ start: curStart, length: curLen, val: curVal });
      if (curLen > maxRun) maxRun = curLen;
      curVal = v;
      curStart = idx;
      curLen = 1;
    }
  }
  runs.push({ start: curStart, length: curLen, val: curVal });
  if (curLen > maxRun) maxRun = curLen;

  return {
    isUniform: false,
    uniformValue: first,
    maxRun,
    exceeding: runs,
    thresholdCheck: () => false,
  };
}

export function analyzeWeaveability(
  matrix: number[][],
  maxFloatAllowed: number,
): WeaveabilityReport {
  const height = matrix.length;
  const width = matrix[0]?.length ?? 0;

  if (height === 0 || width === 0) {
    return {
      maxFloatAllowed,
      maxWarpFloat: 0,
      maxWeftFloat: 0,
      interlacementPercent: 0,
      unboundThreads: [],
      floatDefects: [],
      status: "AMAN",
    };
  }

  const unboundThreads: UnboundDefect[] = [];
  const floatDefects: FloatDefect[] = [];
  let maxWeftFloat = 1;
  let maxWarpFloat = 1;

  // 1. Cek baris (benang pakan / weft)
  for (let r = 0; r < height; r += 1) {
    const row = matrix[r]!.map((v) => (v ? 1 : 0));
    const scanned = scanCyclicRuns(row);
    if (scanned.maxRun > maxWeftFloat) maxWeftFloat = scanned.maxRun;

    if (scanned.isUniform) {
      const state = scanned.uniformValue === 1 ? "selalu-bawah" : "selalu-atas";
      unboundThreads.push({
        axis: "pakan",
        index: r + 1,
        state,
        message: `Benang pakan baris #${r + 1} sama sekali tidak terikat (${state === "selalu-atas" ? "mengapung penuh di bawah lungsin" : "tertutup penuh lungsin"}).`,
      });
      continue;
    }

    for (const run of scanned.exceeding) {
      if (run.length > maxFloatAllowed) {
        const cells: Array<{ row: number; col: number }> = [];
        for (let k = 0; k < run.length; k += 1) {
          cells.push({ row: r, col: (run.start + k) % width });
        }
        const side = run.val === 1 ? "bawah" : "atas";
        floatDefects.push({
          axis: "pakan",
          index: r + 1,
          start: run.start + 1,
          length: run.length,
          side,
          cells,
          message: `Float pakan baris #${r + 1} sepanjang ${run.length} benang (batas ${maxFloatAllowed}).`,
        });
      }
    }
  }

  // 2. Cek kolom (benang lungsin / warp)
  for (let c = 0; c < width; c += 1) {
    const col: number[] = [];
    for (let r = 0; r < height; r += 1) {
      col.push(matrix[r]?.[c] ? 1 : 0);
    }
    const scanned = scanCyclicRuns(col);
    if (scanned.maxRun > maxWarpFloat) maxWarpFloat = scanned.maxRun;

    if (scanned.isUniform) {
      const state = scanned.uniformValue === 1 ? "selalu-atas" : "selalu-bawah";
      unboundThreads.push({
        axis: "lungsin",
        index: c + 1,
        state,
        message: `Benang lungsin kolom #${c + 1} tidak terikat silang (${state === "selalu-atas" ? "selalu di atas" : "selalu di bawah"}).`,
      });
      continue;
    }

    for (const run of scanned.exceeding) {
      if (run.length > maxFloatAllowed) {
        const cells: Array<{ row: number; col: number }> = [];
        for (let k = 0; k < run.length; k += 1) {
          cells.push({ row: (run.start + k) % height, col: c });
        }
        const side = run.val === 1 ? "atas" : "bawah";
        floatDefects.push({
          axis: "lungsin",
          index: c + 1,
          start: run.start + 1,
          length: run.length,
          side,
          cells,
          message: `Float lungsin kolom #${c + 1} sepanjang ${run.length} benang (batas ${maxFloatAllowed}).`,
        });
      }
    }
  }

  // 3. Hitung persentase silangan (interlacement density) secara siklik
  let transitions = 0;
  const maxTransitions = 2 * width * height;
  for (let r = 0; r < height; r += 1) {
    for (let c = 0; c < width; c += 1) {
      const cur = matrix[r]?.[c] ? 1 : 0;
      const right = matrix[r]?.[(c + 1) % width] ? 1 : 0;
      const down = matrix[(r + 1) % height]?.[c] ? 1 : 0;
      if (cur !== right) transitions += 1;
      if (cur !== down) transitions += 1;
    }
  }
  const interlacementPercent =
    maxTransitions > 0 ? Math.round((transitions * 100) / maxTransitions) : 0;

  const status: WeaveabilityReport["status"] =
    unboundThreads.length > 0
      ? "CACAT"
      : floatDefects.length > 0
        ? "PERINGATAN"
        : "AMAN";

  return {
    maxFloatAllowed,
    maxWarpFloat,
    maxWeftFloat,
    interlacementPercent,
    unboundThreads,
    floatDefects,
    status,
  };
}

export function estimateYarnGrammage(params: GrammageParams): GrammageEstimate {
  const widthCm = Math.max(1, params.widthCm);
  const lengthCm = Math.max(1, params.lengthCm);
  const epi = Math.max(1, params.epi);
  const ppi = Math.max(1, params.ppi);
  const takeUp = (params.takeUpPct ?? 10) / 100;
  const waste = (params.wastePct ?? 8) / 100;
  const factor = 1 + takeUp + waste;

  const warpEndsTotal = Math.ceil((widthCm / 2.54) * epi);
  const weftPicksTotal = Math.ceil((lengthCm / 2.54) * ppi);

  const warpMeters = Math.round(warpEndsTotal * (lengthCm / 100) * factor);
  const weftMeters = Math.round(weftPicksTotal * (widthCm / 100) * factor);

  // Tex = gram per 1.000 meter
  const warpGrams = Math.round((warpMeters * params.warpTex) / 1000);
  const weftGrams = Math.round((weftMeters * params.weftTex) / 1000);

  return {
    warpEndsTotal,
    weftPicksTotal,
    warpMeters,
    weftMeters,
    warpGrams,
    weftGrams,
    totalGrams: warpGrams + weftGrams,
  };
}
