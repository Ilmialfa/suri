import { estimateYarnGrammage } from "../physics.js";
import { classifyLoom } from "../tensor.js";
import { FabricMatrix, WeaveDraft, WeaveabilityReport } from "../types.js";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildCompactDraftSvg(draft: WeaveDraft, fabric: FabricMatrix): string {
  const shafts = draft.tieUp.length;
  const treadles = draft.tieUp[0]?.length ?? 0;
  const w = fabric.width;
  const h = fabric.height;
  const cell = Math.max(8, Math.min(14, Math.floor(320 / Math.max(w + treadles + 2, h + shafts + 2))));
  const gap = 8;

  const totalW = w * cell + gap + treadles * cell + 4;
  const totalH = shafts * cell + gap + h * cell + 4;
  const tieX0 = w * cell + gap;
  const fabricY0 = shafts * cell + gap;

  const rects: string[] = [];

  // Cucukan (top-left): s = shaftCount - shaft (top shaft = S, bottom = 1)
  for (let c = 0; c < w; c += 1) {
    const shaft = draft.threading[c] ?? 1;
    const y = (shafts - shaft) * cell;
    rects.push(`<rect x="${c * cell}" y="${y}" width="${cell}" height="${cell}" fill="#1D3557" />`);
  }

  // Ikatan (top-right)
  for (let s = 0; s < shafts; s += 1) {
    for (let p = 0; p < treadles; p += 1) {
      if (draft.tieUp[s]?.[p]) {
        const y = (shafts - 1 - s) * cell;
        rects.push(`<rect x="${tieX0 + p * cell}" y="${y}" width="${cell}" height="${cell}" fill="#8B2626" />`);
      }
    }
  }

  // Kain Tenun (bottom-left)
  for (let r = 0; r < h; r += 1) {
    for (let c = 0; c < w; c += 1) {
      const up = fabric.cells[r]?.[c] === 1;
      const fill = up ? (fabric.warpHexes[c] ?? "#1D3557") : (fabric.weftHexes[r] ?? "#F2EDE2");
      rects.push(`<rect x="${c * cell}" y="${fabricY0 + r * cell}" width="${cell}" height="${cell}" fill="${fill}" stroke="#CFC5B2" stroke-width="0.6" />`);
    }
  }

  // Injakan (bottom-right)
  for (let r = 0; r < h; r += 1) {
    const trd = (draft.treadling[r] ?? 1) - 1;
    rects.push(`<rect x="${tieX0 + trd * cell}" y="${fabricY0 + r * cell}" width="${cell}" height="${cell}" fill="#5C3317" />`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" style="max-width:100%;height:auto;border:1px solid #5C3317;background:#F2EDE2;">
    <rect x="0" y="0" width="${w * cell}" height="${shafts * cell}" fill="#E9E2D2" stroke="#5C3317" stroke-width="1" />
    <rect x="${tieX0}" y="0" width="${treadles * cell}" height="${shafts * cell}" fill="#E9E2D2" stroke="#8B2626" stroke-width="1" />
    <rect x="0" y="${fabricY0}" width="${w * cell}" height="${h * cell}" fill="#F2EDE2" stroke="#1D3557" stroke-width="1" />
    <rect x="${tieX0}" y="${fabricY0}" width="${treadles * cell}" height="${h * cell}" fill="#E9E2D2" stroke="#5C3317" stroke-width="1" />
    ${rects.join("")}
  </svg>`;
}

export function buildMillimeterCardInnerHtml(
  draft: WeaveDraft,
  fabric: FabricMatrix,
  report: WeaveabilityReport,
  widthCm = 110,
  lengthCm = 200,
): string {
  const shafts = draft.tieUp.length;
  const treadles = draft.tieUp[0]?.length ?? 0;
  const loomClass = classifyLoom(shafts);
  const gram = estimateYarnGrammage({
    widthCm,
    lengthCm,
    epi: draft.epi,
    ppi: draft.ppi,
    warpTex: draft.warpTex,
    weftTex: draft.weftTex,
  });

  const tieRows = Array.from({ length: treadles }, (_, p) => {
    const lifted: number[] = [];
    for (let s = 0; s < shafts; s += 1) {
      if (draft.tieUp[s]?.[p]) lifted.push(s + 1);
    }
    return `<tr><td class="mono center">Injakan ${p + 1}</td><td class="mono">${lifted.map((x) => `Gun ${x}`).join(", ") || "-"}</td></tr>`;
  }).join("");

  return `
  <div class="a4-card">
    <div class="a4-card-head">
      <div>
        <div class="a4-kicker">KARTU KERJA ALAT TENUN FISIK (ATBM)</div>
        <h2 class="a4-title">${esc(draft.title)}</h2>
        <div class="a4-sub">${esc(draft.origin)} &bull; ${esc(draft.category)}</div>
      </div>
      <div class="a4-loom-tag">
        <div>${shafts} Gun &times; ${treadles} Injakan</div>
        <div>Kelas Alat: ${esc(loomClass)}</div>
      </div>
    </div>

    <div class="a4-rule"></div>

    <div class="a4-svg-wrap">
      ${buildCompactDraftSvg(draft, fabric)}
    </div>

    <div class="a4-grid-two">
      <div>
        <div class="a4-sec-title">1. Skema Cucukan &amp; Ikatan Gun</div>
        <div class="mono small" style="margin-bottom:6px;word-break:break-word;"><strong>Cucukan:</strong> [${draft.threading.join(", ")}]</div>
        <div class="mono small" style="margin-bottom:8px;word-break:break-word;"><strong>Injakan:</strong> [${draft.treadling.join(", ")}]</div>
        <table class="a4-table">
          <thead><tr><th>Injakan Kaki</th><th>Gun yang Diangkat</th></tr></thead>
          <tbody>${tieRows}</tbody>
        </table>
      </div>
      <div>
        <div class="a4-sec-title">2. Kelayakan Fisik &amp; Kebutuhan Benang (${widthCm} &times; ${lengthCm} cm)</div>
        <table class="a4-table">
          <tbody>
            <tr><td>Status Anyaman</td><td class="mono">${esc(report.status)} (Batas Float: ${report.maxFloatAllowed})</td></tr>
            <tr><td>Float Maks. Lungsin / Pakan</td><td class="mono">${report.maxWarpFloat} / ${report.maxWeftFloat} helai</td></tr>
            <tr><td>Kepadatan Silangan</td><td class="mono">${report.interlacementPercent}%</td></tr>
            <tr><td>Total Benang Lungsin (${draft.epi} EPI)</td><td class="mono num">${gram.warpEndsTotal} helai (${gram.warpMeters} m)</td></tr>
            <tr><td>Berat Benang Lungsin (${draft.warpTex} Tex)</td><td class="mono num">${gram.warpGrams} gram</td></tr>
            <tr><td>Berat Benang Pakan (${draft.weftTex} Tex)</td><td class="mono num">${gram.weftGrams} gram</td></tr>
            <tr><td><strong>Total Perkiraan Benang</strong></td><td class="mono num"><strong>${gram.totalGrams} gram</strong></td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

export function exportMillimeterCardHtml(
  draft: WeaveDraft,
  fabric: FabricMatrix,
  report: WeaveabilityReport,
  widthCm = 110,
  lengthCm = 200,
): string {
  const inner = buildMillimeterCardInnerHtml(draft, fabric, report, widthCm, lengthCm);
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Kartu Kerja ATBM — ${esc(draft.title)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: #F2EDE2; color: #5C3317; font-family: "Fraunces", Georgia, serif; }
  .a4-card { max-width: 186mm; margin: 0 auto; border: 1.5pt solid #5C3317; padding: 10mm; background: #F2EDE2; }
  .a4-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .a4-kicker { font-family: "Fragment Mono", monospace; font-size: 8.5pt; color: #8B2626; }
  .a4-title { margin: 2px 0; font-size: 16pt; color: #1D3557; }
  .a4-sub { font-size: 9.5pt; color: #5C3317; }
  .a4-loom-tag { border: 1px solid #1D3557; padding: 5px 8px; font-family: "Fragment Mono", monospace; font-size: 8.5pt; color: #1D3557; text-align: right; }
  .a4-rule { border-top: 2px solid #8B2626; margin: 10px 0 14px 0; }
  .a4-svg-wrap { text-align: center; margin-bottom: 14px; }
  .a4-grid-two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .a4-sec-title { font-weight: 700; font-size: 10pt; border-bottom: 1px solid #8B2626; padding-bottom: 3px; margin-bottom: 6px; color: #1D3557; }
  .a4-table { width: 100%; border-collapse: collapse; font-size: 8.6pt; }
  .a4-table th, .a4-table td { border: 1px solid #CFC5B2; padding: 4px 6px; text-align: left; }
  .a4-table th { background: #E9E2D2; font-family: "Fragment Mono", monospace; }
  .mono { font-family: "Fragment Mono", monospace; }
  .small { font-size: 8pt; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .center { text-align: center; }
  @media print { body { padding: 0; background: #F2EDE2; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>${inner}</body>
</html>
`;
}
