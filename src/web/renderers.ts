import { buildMillimeterCardInnerHtml } from "../core/exporters/millimeter-card.js";
import { estimateYarnGrammage } from "../core/physics.js";
import { serializeSuri } from "../core/dsl.js";
import { FabricMatrix, LoomClass, SuriDiagnostic, WeaveDraft, WeaveabilityReport } from "../core/types.js";
import { exportWif } from "../core/wif.js";

export type AtelierTab = "fisik" | "kode" | "kartu";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderMetricsStrip(
  draft: WeaveDraft,
  loomClass: LoomClass,
  report: WeaveabilityReport,
  widthCm: number,
  lengthCm: number,
): string {
  const shafts = draft.tieUp.length;
  const treadles = draft.tieUp[0]?.length ?? 0;
  const maxF = Math.max(report.maxWarpFloat, report.maxWeftFloat);
  const gram = estimateYarnGrammage({
    widthCm,
    lengthCm,
    epi: draft.epi,
    ppi: draft.ppi,
    warpTex: draft.warpTex,
    weftTex: draft.weftTex,
  });

  const statusCls =
    report.status === "CACAT" ? "is-bad" : report.status === "PERINGATAN" ? "is-warn" : "";

  return `
    <div class="metric-item">
      <span class="metric-label">Kebutuhan Gun ATBM</span>
      <span class="metric-value">${shafts} gun &times; ${treadles} injakan (${esc(loomClass)})</span>
    </div>
    <div class="metric-item">
      <span class="metric-label">Float Maksimal / Status</span>
      <span class="metric-value ${statusCls}">${maxF} helai (batas ${report.maxFloatAllowed}) &bull; ${esc(report.status)}</span>
    </div>
    <div class="metric-item">
      <span class="metric-label">Kepadatan Silangan</span>
      <span class="metric-value">${report.interlacementPercent}% &bull; ${draft.epi} EPI / ${draft.ppi} PPI</span>
    </div>
    <div class="metric-item">
      <span class="metric-label">Estimasi Benang (${widthCm}&times;${lengthCm} cm)</span>
      <span class="metric-value">${gram.totalGrams} gram (${gram.warpEndsTotal} lungsin)</span>
    </div>`;
}

export function renderFisikTab(
  draft: WeaveDraft,
  report: WeaveabilityReport,
  widthCm: number,
  lengthCm: number,
): string {
  const gram = estimateYarnGrammage({
    widthCm,
    lengthCm,
    epi: draft.epi,
    ppi: draft.ppi,
    warpTex: draft.warpTex,
    weftTex: draft.weftTex,
  });

  const defectItems: string[] = [];
  for (const u of report.unboundThreads) {
    defectItems.push(`<li><span class="defect-tag">[SUR-W001]</span> ${esc(u.message)}</li>`);
  }
  for (const f of report.floatDefects.slice(0, 12)) {
    defectItems.push(`<li><span class="defect-tag">[SUR-W002]</span> ${esc(f.message)}</li>`);
  }
  if (report.floatDefects.length > 12) {
    defectItems.push(`<li>&hellip;dan ${report.floatDefects.length - 12} bentang float panjang lainnya.</li>`);
  }

  const defectHtml =
    defectItems.length === 0
      ? `<p style="margin:0;color:#1D3557;">Semua benang lungsin dan pakan terikat silang dengan aman (tidak ada float melebihi ${report.maxFloatAllowed} helai).</p>`
      : `<ul class="defect-list">${defectItems.join("")}</ul>`;

  return `
    <div class="quiet-grid">
      <div>
        <h3 class="quiet-heading">Pemeriksaan Kelayakan Tenun Fisik</h3>
        ${defectHtml}
      </div>
      <div>
        <h3 class="quiet-heading">Kalkulator Gramasi Benang &amp; Panjang Lungsin</h3>
        <div class="size-form">
          <label>Lebar (cm): <input type="number" id="inp-width-cm" min="20" max="300" value="${widthCm}" /></label>
          <label>Panjang (cm): <input type="number" id="inp-length-cm" min="20" max="1000" value="${lengthCm}" /></label>
        </div>
        <div class="clean-table-wrap">
          <table class="clean-table">
            <thead><tr><th>Komponen</th><th class="num">Jumlah</th><th class="num">Panjang</th><th class="num">Berat</th></tr></thead>
            <tbody>
              <tr><td>Lungsin (${draft.warpTex} Tex)</td><td class="num">${gram.warpEndsTotal} helai</td><td class="num">${gram.warpMeters} m</td><td class="num">${gram.warpGrams} g</td></tr>
              <tr><td>Pakan (${draft.weftTex} Tex)</td><td class="num">${gram.weftPicksTotal} baris</td><td class="num">${gram.weftMeters} m</td><td class="num">${gram.weftGrams} g</td></tr>
              <tr><td><strong>Total Benang Siap Beli</strong></td><td class="num">&mdash;</td><td class="num"><strong>${gram.warpMeters + gram.weftMeters} m</strong></td><td class="num"><strong>${gram.totalGrams} g</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

export function renderKodeTab(
  draft: WeaveDraft,
  sourceText: string,
  diagnostics: SuriDiagnostic[],
): string {
  const wifText = exportWif(draft);
  const diagNote = diagnostics
    .filter((d) => d.code.startsWith("SUR-P"))
    .map((d) => `<div style="color:#8B2626;font-size:0.8rem;">[${esc(d.code)}] baris ${d.line}: ${esc(d.message)}</div>`)
    .join("");

  return `
    <div class="quiet-grid">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 class="quiet-heading" style="margin:0;">Kode Sumber .suri (Dua Arah)</h3>
          <div style="display:flex;gap:8px;">
            <button type="button" id="btn-apply-code" class="btn-primary">Terapkan Kode</button>
            <button type="button" id="btn-share-url" class="btn-quiet">Salin Tautan</button>
          </div>
        </div>
        ${diagNote}
        <textarea id="suri-code-editor" class="code-area" spellcheck="false" aria-label="Editor kode sumber SURI">${esc(sourceText)}</textarea>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 class="quiet-heading" style="margin:0;">Keluaran Standar Tekstil .WIF 1.1</h3>
          <span style="font-size:0.76rem;">Kompatibel Fiberworks / WeavePoint</span>
        </div>
        <textarea class="code-area" readonly aria-label="Keluaran berkas WIF">${esc(wifText)}</textarea>
      </div>
    </div>`;
}

export function renderKartuTab(
  draft: WeaveDraft,
  fabric: FabricMatrix,
  report: WeaveabilityReport,
  widthCm: number,
  lengthCm: number,
): string {
  const innerCard = buildMillimeterCardInnerHtml(draft, fabric, report, widthCm, lengthCm);
  return `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
      <span>Pratinjau 1 halaman A4 siap cetak untuk dibawa ke alat tenun kayu fisik ATBM.</span>
      <div style="display:flex;gap:8px;">
        <button type="button" id="btn-print-tab-a4" class="btn-primary">Cetak / Simpan PDF (A4)</button>
        <button type="button" id="btn-download-a4" class="btn-quiet">Unduh HTML A4</button>
      </div>
    </div>
    <div class="a4-frame">${innerCard}</div>
    <div style="margin-top:24px;">
      <h3 class="quiet-heading">Perintah CLI Lokal (Node.js)</h3>
      <pre class="code-area" style="min-height:auto;">suri periksa examples/01-songket-siak-pucuk-rebung.suri
suri faktorisasi examples/01-songket-siak-pucuk-rebung.suri
suri gramasi examples/01-songket-siak-pucuk-rebung.suri --lebar 110 --panjang 200
suri ekspor-wif examples/01-songket-siak-pucuk-rebung.suri -o siak.wif
suri kartu-a4 examples/01-songket-siak-pucuk-rebung.suri -o kartu-siak.html</pre>
    </div>`;
}

// Re-export helpers neatly so Vite uses serialized string consistently
export { serializeSuri };
