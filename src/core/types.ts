export type LoomClass = "4-shaft" | "8-shaft" | "songket-lidi";

export interface YarnColor {
  id: string;
  name: string;
  hex: string;
}

export interface WeaveDraft {
  title: string;
  origin: string;
  category: string;
  maxFloat: number;
  epi: number;
  ppi: number;
  warpTex: number;
  weftTex: number;
  palette: YarnColor[];
  /** 1-indexed shaft per warp column (length = W) */
  threading: number[];
  /** tieUp[shaftIdx][treadleIdx] = 0 | 1 (shaftCount x treadleCount) */
  tieUp: number[][];
  /** 1-indexed treadle per weft row (length = H) */
  treadling: number[];
  /** Palette color id per warp column */
  warpColors: string[];
  /** Palette color id per weft row */
  weftColors: string[];
}

export interface FabricMatrix {
  width: number;
  height: number;
  cells: number[][];
  warpHexes: string[];
  weftHexes: string[];
}

export interface FactorizationResult {
  shaftCount: number;
  treadleCount: number;
  loomClass: LoomClass;
  threading: number[];
  tieUp: number[][];
  treadling: number[];
}

export interface FloatDefect {
  axis: "lungsin" | "pakan";
  index: number;
  start: number;
  length: number;
  side: "atas" | "bawah";
  cells: Array<{ row: number; col: number }>;
  message: string;
}

export interface UnboundDefect {
  axis: "lungsin" | "pakan";
  index: number;
  state: "selalu-atas" | "selalu-bawah";
  message: string;
}

export interface WeaveabilityReport {
  maxFloatAllowed: number;
  maxWarpFloat: number;
  maxWeftFloat: number;
  interlacementPercent: number;
  unboundThreads: UnboundDefect[];
  floatDefects: FloatDefect[];
  status: "AMAN" | "PERINGATAN" | "CACAT";
}

export interface GrammageParams {
  widthCm: number;
  lengthCm: number;
  epi: number;
  ppi: number;
  warpTex: number;
  weftTex: number;
  takeUpPct?: number;
  wastePct?: number;
}

export interface GrammageEstimate {
  warpEndsTotal: number;
  weftPicksTotal: number;
  warpMeters: number;
  weftMeters: number;
  warpGrams: number;
  weftGrams: number;
  totalGrams: number;
}

export interface SuriDiagnostic {
  code: string;
  severity: "error" | "warning";
  line: number;
  message: string;
  hint?: string;
}

export interface CompileSuriResult {
  ok: boolean;
  draft: WeaveDraft | null;
  fabric: FabricMatrix | null;
  loomClass: LoomClass | null;
  weaveability: WeaveabilityReport | null;
  diagnostics: SuriDiagnostic[];
}
