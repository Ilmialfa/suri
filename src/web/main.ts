import "./style.css";
import { compileSuri, serializeSuri } from "../core/dsl.js";
import {
  buildMillimeterCardInnerHtml,
  exportMillimeterCardHtml,
} from "../core/exporters/millimeter-card.js";
import { analyzeWeaveability } from "../core/physics.js";
import { classifyLoom, computeDrawdown, factorizeFabric } from "../core/tensor.js";
import {
  FabricMatrix,
  LoomClass,
  SuriDiagnostic,
  WeaveDraft,
  WeaveabilityReport,
} from "../core/types.js";
import { exportWif, importWif } from "../core/wif.js";
import { getSuriPresetById, SURI_PRESETS } from "../presets/index.js";
import {
  AtelierTab,
  renderFisikTab,
  renderKartuTab,
  renderKodeTab,
  renderMetricsStrip,
} from "./renderers.js";
import { renderInteractiveStageSvg } from "./stage-svg.js";
import { decodeSuriHash, encodeSuriHash } from "./url-state.js";

const presetSelect = document.getElementById("preset-select") as HTMLSelectElement;
const viewModeSelect = document.getElementById("view-mode-select") as HTMLSelectElement;
const repeatSelect = document.getElementById("repeat-select") as HTMLSelectElement;
const chkHighlightDefects = document.getElementById("chk-highlight-defects") as HTMLInputElement;
const btnApplyFix = document.getElementById("btn-apply-fix") as HTMLButtonElement;
const stageHint = document.getElementById("stage-hint") as HTMLSpanElement;
const stageHost = document.getElementById("loom-canvas-host") as HTMLDivElement;
const metricsStrip = document.getElementById("metrics-strip") as HTMLDivElement;
const drawerPanel = document.getElementById("drawer-panel") as HTMLDivElement;
const footerLoomTag = document.getElementById("footer-loom-tag") as HTMLSpanElement;
const printOnlyCard = document.getElementById("print-only-card") as HTMLElement;

let activePresetId = SURI_PRESETS[0]!.id;
let activeTab: AtelierTab = "fisik";
let viewMode: "yarn" | "draft" = "yarn";
let repeat: 1 | 2 = 1;
let highlightDefects = true;
let widthCm = 110;
let lengthCm = 200;
let isPainting = false;
let paintTargetValue = 1;

let currentSource = SURI_PRESETS[0]!.source;
let currentDraft!: WeaveDraft;
let currentFabric!: FabricMatrix;
let currentReport!: WeaveabilityReport;
let currentLoomClass!: LoomClass;
let currentDiagnostics: SuriDiagnostic[] = [];

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function recomputeFromDraft(draft: WeaveDraft): void {
  currentDraft = draft;
  currentFabric = computeDrawdown(draft);
  currentReport = analyzeWeaveability(currentFabric.cells, draft.maxFloat);
  currentLoomClass = classifyLoom(draft.tieUp.length);
  currentSource = serializeSuri(draft);
  renderAll();
}

function loadFromSource(source: string): void {
  const res = compileSuri(source);
  currentSource = source;
  currentDiagnostics = res.diagnostics;
  if (res.draft && res.fabric && res.weaveability && res.loomClass) {
    currentDraft = res.draft;
    currentFabric = res.fabric;
    currentReport = res.weaveability;
    currentLoomClass = res.loomClass;
  }
  renderAll();
}

function renderDrawer(): void {
  if (activeTab === "fisik") {
    drawerPanel.innerHTML = renderFisikTab(currentDraft, currentReport, widthCm, lengthCm);
    const inpW = document.getElementById("inp-width-cm") as HTMLInputElement | null;
    const inpL = document.getElementById("inp-length-cm") as HTMLInputElement | null;
    inpW?.addEventListener("change", () => {
      widthCm = Math.max(20, Math.min(300, Number(inpW.value) || 110));
      renderAll();
    });
    inpL?.addEventListener("change", () => {
      lengthCm = Math.max(20, Math.min(1000, Number(inpL.value) || 200));
      renderAll();
    });
  } else if (activeTab === "kode") {
    drawerPanel.innerHTML = renderKodeTab(currentDraft, currentSource, currentDiagnostics);
    const codeEditor = document.getElementById("suri-code-editor") as HTMLTextAreaElement | null;
    document.getElementById("btn-apply-code")?.addEventListener("click", () => {
      if (codeEditor) {
        loadFromSource(codeEditor.value);
      }
    });
    document.getElementById("btn-share-url")?.addEventListener("click", () => {
      const h = encodeSuriHash(currentSource);
      history.replaceState(null, "", h);
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(window.location.href);
      }
      stageHint.textContent = "Tautan pola luring (#suri=) tersimpan di address bar.";
    });
  } else {
    drawerPanel.innerHTML = renderKartuTab(
      currentDraft,
      currentFabric,
      currentReport,
      widthCm,
      lengthCm,
    );
    document.getElementById("btn-print-tab-a4")?.addEventListener("click", () => {
      window.print();
    });
    document.getElementById("btn-download-a4")?.addEventListener("click", () => {
      const html = exportMillimeterCardHtml(
        currentDraft,
        currentFabric,
        currentReport,
        widthCm,
        lengthCm,
      );
      triggerDownload("kartu-kerja-atbm-a4.html", html, "text/html;charset=utf-8");
    });
  }
}

function renderAll(): void {
  const preset = getSuriPresetById(activePresetId);
  btnApplyFix.hidden = !(
    preset?.fixedSource && currentReport.status !== "AMAN"
  );

  stageHost.innerHTML = renderInteractiveStageSvg({
    draft: currentDraft,
    fabric: currentFabric,
    report: currentReport,
    viewMode,
    repeat,
    highlightDefects,
  });

  metricsStrip.innerHTML = renderMetricsStrip(
    currentDraft,
    currentLoomClass,
    currentReport,
    widthCm,
    lengthCm,
  );

  footerLoomTag.textContent = `${currentDraft.title} • ${currentDraft.tieUp.length} gun (${currentLoomClass})`;
  printOnlyCard.innerHTML = buildMillimeterCardInnerHtml(
    currentDraft,
    currentFabric,
    currentReport,
    widthCm,
    lengthCm,
  );

  renderDrawer();
}

function applyCellInteraction(target: SVGElement, forcePaint: boolean): void {
  const quad = target.dataset.quad;
  if (!quad) return;

  if (quad === "threading") {
    const col = Number(target.dataset.col);
    const shaft = Number(target.dataset.shaft);
    if (!Number.isNaN(col) && !Number.isNaN(shaft)) {
      const next = structuredClone(currentDraft);
      next.threading[col] = shaft;
      recomputeFromDraft(next);
    }
  } else if (quad === "tieup") {
    const shaft = Number(target.dataset.shaft);
    const treadle = Number(target.dataset.treadle);
    if (!Number.isNaN(shaft) && !Number.isNaN(treadle)) {
      const next = structuredClone(currentDraft);
      const cur = next.tieUp[shaft - 1]?.[treadle - 1] ?? 0;
      next.tieUp[shaft - 1]![treadle - 1] = cur ? 0 : 1;
      recomputeFromDraft(next);
    }
  } else if (quad === "treadling") {
    const row = Number(target.dataset.row);
    const treadle = Number(target.dataset.treadle);
    if (!Number.isNaN(row) && !Number.isNaN(treadle)) {
      const next = structuredClone(currentDraft);
      next.treadling[row] = treadle;
      recomputeFromDraft(next);
    }
  } else if (quad === "drawdown") {
    const row = Number(target.dataset.row);
    const col = Number(target.dataset.col);
    if (Number.isNaN(row) || Number.isNaN(col)) return;
    const matrix = currentFabric.cells.map((r) => [...r]);
    const currentBit = matrix[row]?.[col] ? 1 : 0;
    if (!forcePaint && currentBit === paintTargetValue) return;
    const nextBit = forcePaint ? (currentBit ? 0 : 1) : paintTargetValue;
    if (forcePaint) {
      paintTargetValue = nextBit;
    }
    matrix[row]![col] = nextBit;

    // Dekomposisi Matriks Balik secara real-time!
    const factorized = factorizeFabric(matrix);
    const next: WeaveDraft = {
      ...structuredClone(currentDraft),
      threading: factorized.threading,
      tieUp: factorized.tieUp,
      treadling: factorized.treadling,
    };
    recomputeFromDraft(next);
  }
}

function init(): void {
  for (const p of SURI_PRESETS) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.label;
    presetSelect.appendChild(opt);
  }

  const fromHash = decodeSuriHash(window.location.hash);
  if (fromHash) {
    activePresetId = "";
    loadFromSource(fromHash);
  } else {
    presetSelect.value = SURI_PRESETS[0]!.id;
    loadFromSource(SURI_PRESETS[0]!.source);
  }

  presetSelect.addEventListener("change", () => {
    const found = getSuriPresetById(presetSelect.value);
    if (!found) return;
    activePresetId = found.id;
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    loadFromSource(found.source);
  });

  viewModeSelect.addEventListener("change", () => {
    viewMode = viewModeSelect.value === "draft" ? "draft" : "yarn";
    renderAll();
  });

  repeatSelect.addEventListener("change", () => {
    repeat = repeatSelect.value === "2" ? 2 : 1;
    renderAll();
  });

  chkHighlightDefects.addEventListener("change", () => {
    highlightDefects = chkHighlightDefects.checked;
    renderAll();
  });

  btnApplyFix.addEventListener("click", () => {
    const preset = getSuriPresetById(activePresetId);
    if (preset?.fixedSource) {
      loadFromSource(preset.fixedSource);
    }
  });

  document.getElementById("btn-export-wif")?.addEventListener("click", () => {
    const wif = exportWif(currentDraft);
    const slug = (activePresetId || "pola-tenun").replace(/[^a-z0-9\-]/gi, "-");
    triggerDownload(`${slug}.wif`, wif, "text/plain;charset=utf-8");
  });

  document.getElementById("btn-print-a4")?.addEventListener("click", () => {
    window.print();
  });

  const wifInput = document.getElementById("wif-file-input") as HTMLInputElement;
  wifInput.addEventListener("change", async () => {
    const file = wifInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const imported = importWif(text);
      activePresetId = "";
      recomputeFromDraft(imported);
      stageHint.textContent = `Berhasil mengimpor "${file.name}" (${imported.tieUp.length} gun).`;
    } catch (err) {
      stageHint.textContent = `Gagal mengimpor .WIF: ${err instanceof Error ? err.message : String(err)}`;
    }
  });

  document.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".drawer-tab").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      activeTab = (btn.dataset.tab as AtelierTab) ?? "fisik";
      renderDrawer();
    });
  });

  // Interaksi kanvas SVG 4 kuadran (klik & seret pada motif kain)
  stageHost.addEventListener("pointerdown", (e) => {
    const target = e.target as SVGElement | null;
    if (!target || !target.dataset.quad) return;
    isPainting = target.dataset.quad === "drawdown";
    applyCellInteraction(target, true);
  });

  stageHost.addEventListener("pointerover", (e) => {
    if (!isPainting) return;
    const target = e.target as SVGElement | null;
    if (target && target.dataset.quad === "drawdown") {
      applyCellInteraction(target, false);
    }
  });

  window.addEventListener("pointerup", () => {
    isPainting = false;
  });
}

init();
