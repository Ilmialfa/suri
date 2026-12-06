import {
  FabricMatrix,
  FactorizationResult,
  LoomClass,
  WeaveDraft,
  YarnColor,
} from "./types.js";

export function classifyLoom(shaftCount: number): LoomClass {
  if (shaftCount <= 4) return "4-shaft";
  if (shaftCount <= 8) return "8-shaft";
  return "songket-lidi";
}

export function normalizeColorList(
  ids: string[],
  targetLength: number,
  palette: YarnColor[],
  fallbackHex: string,
): string[] {
  const paletteMap = new Map(palette.map((c) => [c.id, c.hex]));
  const result: string[] = [];
  for (let i = 0; i < targetLength; i += 1) {
    const id = ids.length > 0 ? ids[i % ids.length]! : "";
    result.push(paletteMap.get(id) ?? fallbackHex);
  }
  return result;
}

export function computeDrawdown(draft: WeaveDraft): FabricMatrix {
  const width = draft.threading.length;
  const height = draft.treadling.length;
  const shaftCount = draft.tieUp.length;
  const treadleCount = draft.tieUp[0]?.length ?? 0;

  const cells: number[][] = [];
  for (let r = 0; r < height; r += 1) {
    const row: number[] = [];
    const treadleIdx = (draft.treadling[r] ?? 1) - 1;
    for (let c = 0; c < width; c += 1) {
      const shaftIdx = (draft.threading[c] ?? 1) - 1;
      let val = 0;
      if (
        shaftIdx >= 0 &&
        shaftIdx < shaftCount &&
        treadleIdx >= 0 &&
        treadleIdx < treadleCount
      ) {
        val = (draft.tieUp[shaftIdx]?.[treadleIdx] ?? 0) ? 1 : 0;
      }
      row.push(val);
    }
    cells.push(row);
  }

  return {
    width,
    height,
    cells,
    warpHexes: normalizeColorList(draft.warpColors, width, draft.palette, "#1D3557"),
    weftHexes: normalizeColorList(draft.weftColors, height, draft.palette, "#F2EDE2"),
  };
}

/**
 * Dekomposisi Matriks Balik Eksak:
 * Mengubah matriks piksel kain H x W menjadi skema Cucukan (T), Ikatan (U),
 * dan Injakan (D) dengan jumlah gun/shaft minimum matematis S_min.
 */
export function factorizeFabric(matrix: number[][]): FactorizationResult {
  const height = matrix.length;
  const width = matrix[0]?.length ?? 0;

  if (height === 0 || width === 0) {
    return {
      shaftCount: 1,
      treadleCount: 1,
      loomClass: "4-shaft",
      threading: [],
      tieUp: [[0]],
      treadling: [],
    };
  }

  // 1. Deduplikasi kolom untuk menemukan himpunan shaft minimum S_min
  const colSigToShaft = new Map<string, number>();
  const repColForShaft: number[] = [];
  const threading: number[] = [];

  for (let c = 0; c < width; c += 1) {
    let sig = "";
    for (let r = 0; r < height; r += 1) {
      sig += matrix[r]?.[c] ? "1" : "0";
    }
    let shaftNum = colSigToShaft.get(sig);
    if (shaftNum === undefined) {
      shaftNum = repColForShaft.length + 1;
      colSigToShaft.set(sig, shaftNum);
      repColForShaft.push(c);
    }
    threading.push(shaftNum);
  }

  // 2. Deduplikasi baris terhadap wakil kolom untuk menemukan treadle minimum P_min
  const rowSigToTreadle = new Map<string, number>();
  const repRowForTreadle: number[] = [];
  const treadling: number[] = [];

  for (let r = 0; r < height; r += 1) {
    let sig = "";
    for (const repCol of repColForShaft) {
      sig += matrix[r]?.[repCol] ? "1" : "0";
    }
    let treadleNum = rowSigToTreadle.get(sig);
    if (treadleNum === undefined) {
      treadleNum = repRowForTreadle.length + 1;
      rowSigToTreadle.set(sig, treadleNum);
      repRowForTreadle.push(r);
    }
    treadling.push(treadleNum);
  }

  const shaftCount = repColForShaft.length;
  const treadleCount = repRowForTreadle.length;
  const tieUp: number[][] = [];

  for (let s = 0; s < shaftCount; s += 1) {
    const row: number[] = [];
    const repCol = repColForShaft[s]!;
    for (let p = 0; p < treadleCount; p += 1) {
      const repRow = repRowForTreadle[p]!;
      row.push(matrix[repRow]?.[repCol] ? 1 : 0);
    }
    tieUp.push(row);
  }

  return {
    shaftCount,
    treadleCount,
    loomClass: classifyLoom(shaftCount),
    threading,
    tieUp,
    treadling,
  };
}

export function tileMatrix(
  matrix: number[][],
  repeatX: number,
  repeatY: number,
): number[][] {
  const h = matrix.length;
  const w = matrix[0]?.length ?? 0;
  if (h === 0 || w === 0) return [];
  const rx = Math.max(1, repeatX);
  const ry = Math.max(1, repeatY);
  const out: number[][] = [];
  for (let r = 0; r < h * ry; r += 1) {
    const srcRow = matrix[r % h]!;
    const row: number[] = [];
    for (let c = 0; c < w * rx; c += 1) {
      row.push(srcRow[c % w] ? 1 : 0);
    }
    out.push(row);
  }
  return out;
}
