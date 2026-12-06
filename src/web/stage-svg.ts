import { tileMatrix } from "../core/tensor.js";
import { FabricMatrix, WeaveDraft, WeaveabilityReport } from "../core/types.js";

export interface StageRenderOptions {
  draft: WeaveDraft;
  fabric: FabricMatrix;
  report: WeaveabilityReport;
  viewMode: "yarn" | "draft";
  repeat: 1 | 2;
  highlightDefects: boolean;
}

export function renderInteractiveStageSvg(opts: StageRenderOptions): string {
  const { draft, fabric, report, viewMode, repeat, highlightDefects } = opts;
  const shafts = draft.tieUp.length;
  const treadles = draft.tieUp[0]?.length ?? 0;

  const baseW = fabric.width;
  const baseH = fabric.height;
  const dispCells = repeat === 2 ? tileMatrix(fabric.cells, 2, 2) : fabric.cells;
  const dispW = dispCells[0]?.length ?? baseW;
  const dispH = dispCells.length;

  // Ukuran sel adaptif agar pas lega di desktop maupun tidak sempit
  const totalCols = dispW + treadles;
  const totalRows = shafts + dispH;
  const cell = Math.max(11, Math.min(20, Math.floor(620 / Math.max(totalCols, totalRows, 16))));

  const padLeft = 28;
  const padTop = 26;
  const padRight = 24;
  const padBottom = 24;
  const gap = 14;

  const fabricX0 = padLeft;
  const tieX0 = padLeft + dispW * cell + gap;
  const topY0 = padTop;
  const fabricY0 = padTop + shafts * cell + gap;

  const svgW = tieX0 + treadles * cell + padRight;
  const svgH = fabricY0 + dispH * cell + padBottom;

  // Kumpulan sel cacat float & benang lepas
  const defectCellKeys = new Set<string>();
  const unboundWarpCols = new Set<number>();
  const unboundWeftRows = new Set<number>();
  if (highlightDefects) {
    for (const d of report.floatDefects) {
      for (const pt of d.cells) {
        defectCellKeys.add(`${pt.row}:${pt.col}`);
      }
    }
    for (const u of report.unboundThreads) {
      if (u.axis === "lungsin") unboundWarpCols.add(u.index - 1);
      else unboundWeftRows.add(u.index - 1);
    }
  }

  const parts: string[] = [];

  // Label kuadran yang tenang
  parts.push(
    `<text x="${fabricX0}" y="16" font-family="Fragment Mono, monospace" font-size="10.5" fill="#1D3557">CUCUKAN (${shafts} GUN)</text>`,
    `<text x="${tieX0}" y="16" font-family="Fragment Mono, monospace" font-size="10.5" fill="#8B2626">IKATAN</text>`,
    `<text x="${fabricX0}" y="${fabricY0 + dispH * cell + 16}" font-family="Fragment Mono, monospace" font-size="10.5" fill="#5C3317">KAIN TENUN (${baseW} &times; ${baseH} HELAI${repeat === 2 ? " &bull; 2x ULANG" : ""})</text>`,
    `<text x="${tieX0}" y="${fabricY0 + dispH * cell + 16}" font-family="Fragment Mono, monospace" font-size="10.5" fill="#5C3317">INJAKAN</text>`,
  );

  // 1. Kuadran Kiri Atas: CUCUKAN (Threading)
  for (let s = 0; s < shafts; s += 1) {
    const shaftNum = shafts - s;
    const y = topY0 + s * cell;
    parts.push(
      `<text x="${fabricX0 - 7}" y="${y + cell * 0.72}" text-anchor="end" font-family="Fragment Mono, monospace" font-size="9.5" fill="#5C3317">${shaftNum}</text>`,
    );
    for (let c = 0; c < dispW; c += 1) {
      const baseC = c % baseW;
      const active = (draft.threading[baseC] ?? 1) === shaftNum;
      const x = fabricX0 + c * cell;
      parts.push(
        `<rect class="loom-cell-interactive" data-quad="threading" data-col="${baseC}" data-shaft="${shaftNum}" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${active ? "#1D3557" : "#F2EDE2"}" stroke="#CFC5B2" stroke-width="0.7" />`,
      );
    }
  }

  // 2. Kuadran Kanan Atas: IKATAN (Tie-Up)
  for (let s = 0; s < shafts; s += 1) {
    const shaftNum = shafts - s;
    const y = topY0 + s * cell;
    for (let p = 0; p < treadles; p += 1) {
      const active = Boolean(draft.tieUp[shaftNum - 1]?.[p]);
      const x = tieX0 + p * cell;
      parts.push(
        `<rect class="loom-cell-interactive" data-quad="tieup" data-shaft="${shaftNum}" data-treadle="${p + 1}" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${active ? "#8B2626" : "#F2EDE2"}" stroke="#CFC5B2" stroke-width="0.7" />`,
      );
    }
  }

  // 3. Kuadran Kiri Bawah: KAIN TENUN (Drawdown - bisa dilukis langsung!)
  for (let r = 0; r < dispH; r += 1) {
    const baseR = r % baseH;
    const y = fabricY0 + r * cell;
    for (let c = 0; c < dispW; c += 1) {
      const baseC = c % baseW;
      const up = dispCells[r]?.[c] === 1;
      const x = fabricX0 + c * cell;

      let fill: string;
      if (viewMode === "draft") {
        fill = up ? "#1D3557" : "#F2EDE2";
      } else {
        fill = up ? (fabric.warpHexes[baseC] ?? "#1D3557") : (fabric.weftHexes[baseR] ?? "#F2EDE2");
      }

      const isDefect =
        highlightDefects &&
        (defectCellKeys.has(`${baseR}:${baseC}`) ||
          unboundWarpCols.has(baseC) ||
          unboundWeftRows.has(baseR));

      parts.push(
        `<rect class="loom-cell-interactive" data-quad="drawdown" data-row="${baseR}" data-col="${baseC}" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${fill}" stroke="#CFC5B2" stroke-width="0.65" />`,
      );

      if (isDefect) {
        parts.push(
          `<rect pointer-events="none" x="${x + 1.5}" y="${y + 1.5}" width="${Math.max(2, cell - 3)}" height="${Math.max(2, cell - 3)}" fill="none" stroke="#8B2626" stroke-width="1.6" />`,
        );
      }
    }
  }

  // 4. Kuadran Kanan Bawah: INJAKAN (Treadling)
  for (let r = 0; r < dispH; r += 1) {
    const baseR = r % baseH;
    const y = fabricY0 + r * cell;
    const activeTrd = draft.treadling[baseR] ?? 1;
    for (let p = 0; p < treadles; p += 1) {
      const active = activeTrd === p + 1;
      const x = tieX0 + p * cell;
      parts.push(
        `<rect class="loom-cell-interactive" data-quad="treadling" data-row="${baseR}" data-treadle="${p + 1}" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${active ? "#5C3317" : "#F2EDE2"}" stroke="#CFC5B2" stroke-width="0.7" />`,
      );
    }
  }

  // Garis tepi tiap kuadran agar tegas dan bersih
  parts.push(
    `<rect pointer-events="none" x="${fabricX0}" y="${topY0}" width="${dispW * cell}" height="${shafts * cell}" fill="none" stroke="#1D3557" stroke-width="1.2" />`,
    `<rect pointer-events="none" x="${tieX0}" y="${topY0}" width="${treadles * cell}" height="${shafts * cell}" fill="none" stroke="#8B2626" stroke-width="1.2" />`,
    `<rect pointer-events="none" x="${fabricX0}" y="${fabricY0}" width="${dispW * cell}" height="${dispH * cell}" fill="none" stroke="#5C3317" stroke-width="1.3" />`,
    `<rect pointer-events="none" x="${tieX0}" y="${fabricY0}" width="${treadles * cell}" height="${dispH * cell}" fill="none" stroke="#5C3317" stroke-width="1.2" />`,
  );

  return `<svg id="loom-stage-svg" class="loom-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" role="img" aria-label="Diagram tenun 4 kuadran">${parts.join("")}</svg>`;
}
