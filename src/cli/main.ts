import fs from "node:fs";
import path from "node:path";
import { compileSuri, serializeSuri } from "../core/dsl.js";
import { exportMillimeterCardHtml } from "../core/exporters/millimeter-card.js";
import { analyzeWeaveability, estimateYarnGrammage } from "../core/physics.js";
import { computeDrawdown, factorizeFabric } from "../core/tensor.js";
import { exportWif, importWif } from "../core/wif.js";
import { getSuriPresetById, SURI_PRESETS } from "../presets/index.js";

const VERSION = "1.0.0";

function printHelp(): void {
  console.log(`SURI (.suri) — Kompilator Kristalografi Pola Tenun Nusantara v${VERSION}

Pemakaian:
  suri periksa <berkas.suri|.wif>
  suri faktorisasi <berkas.suri|.wif>
  suri gramasi <berkas.suri> [--lebar 110] [--panjang 200]
  suri ekspor-wif <berkas.suri> -o <keluaran.wif>
  suri impor-wif <berkas.wif> -o <keluaran.suri>
  suri kartu-a4 <berkas.suri> -o <kartu.html>
  suri contoh [id-preset]
  suri versi
`);
}

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

function loadDraftFromFile(filePath: string) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Berkas tidak ditemukan: ${abs}`);
  }
  const raw = fs.readFileSync(abs, "utf8");
  if (abs.toLowerCase().endsWith(".wif")) {
    const draft = importWif(raw);
    const fabric = computeDrawdown(draft);
    const weaveability = analyzeWeaveability(fabric.cells, draft.maxFloat);
    return { draft, fabric, weaveability, diagnostics: [] };
  }
  const compiled = compileSuri(raw);
  if (!compiled.draft || !compiled.fabric || !compiled.weaveability) {
    for (const d of compiled.diagnostics) {
      console.error(`[${d.code}] baris ${d.line}: ${d.message}`);
    }
    throw new Error("Berkas .suri gagal dikompilasi.");
  }
  return {
    draft: compiled.draft,
    fabric: compiled.fabric,
    weaveability: compiled.weaveability,
    diagnostics: compiled.diagnostics,
  };
}

export function runSuriCli(argv: string[]): number {
  const cmd = argv[0];
  if (!cmd || cmd === "-h" || cmd === "--help") {
    printHelp();
    return 0;
  }

  if (cmd === "versi" || cmd === "-v" || cmd === "--version") {
    console.log(`suri-weave v${VERSION}`);
    return 0;
  }

  if (cmd === "contoh") {
    const id = argv[1];
    if (!id) {
      for (const p of SURI_PRESETS) {
        console.log(`${p.id.padEnd(32)} | ${p.expectedStatus.padEnd(10)} | ${p.label}`);
      }
      return 0;
    }
    const found = getSuriPresetById(id);
    if (!found) {
      console.error(`Preset "${id}" tidak ditemukan.`);
      return 1;
    }
    console.log(found.source);
    return 0;
  }

  const fileArg = argv[1];
  if (!fileArg || fileArg.startsWith("-")) {
    console.error(`Perintah "${cmd}" memerlukan argumen berkas.`);
    return 1;
  }

  let loaded: ReturnType<typeof loadDraftFromFile>;
  try {
    loaded = loadDraftFromFile(fileArg);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }

  const { draft, fabric, weaveability } = loaded;

  if (cmd === "periksa") {
    console.log(`Motif     : ${draft.title} (${draft.origin})`);
    console.log(`Dimensi   : ${fabric.width} lungsin x ${fabric.height} pakan`);
    console.log(`Alat ATBM : ${draft.tieUp.length} gun x ${draft.tieUp[0]?.length ?? 0} injakan`);
    console.log(`Float Maks: ${weaveability.maxWarpFloat} lungsin / ${weaveability.maxWeftFloat} pakan (batas ${weaveability.maxFloatAllowed})`);
    console.log(`Silangan  : ${weaveability.interlacementPercent}%`);
    console.log(`Status    : ${weaveability.status}`);
    for (const u of weaveability.unboundThreads) {
      console.log(`  [CACAT SUR-W001] ${u.message}`);
    }
    for (const f of weaveability.floatDefects) {
      console.log(`  [FLOAT SUR-W002] ${f.message}`);
    }
    return weaveability.status === "AMAN" ? 0 : 1;
  }

  if (cmd === "faktorisasi") {
    const fact = factorizeFabric(fabric.cells);
    console.log(`Faktorisasi Minimal — ${draft.title}`);
    console.log(`Jumlah Gun Minimum     : ${fact.shaftCount}`);
    console.log(`Jumlah Injakan Minimum : ${fact.treadleCount}`);
    console.log(`Klasifikasi Alat       : ${fact.loomClass}`);
    console.log(`CUCUKAN [${fact.threading.join(", ")}]`);
    console.log(`INJAKAN [${fact.treadling.join(", ")}]`);
    return 0;
  }

  if (cmd === "gramasi") {
    const widthCm = Number(getFlag(argv, "--lebar") ?? "110") || 110;
    const lengthCm = Number(getFlag(argv, "--panjang") ?? "200") || 200;
    const gram = estimateYarnGrammage({
      widthCm,
      lengthCm,
      epi: draft.epi,
      ppi: draft.ppi,
      warpTex: draft.warpTex,
      weftTex: draft.weftTex,
    });
    console.log(`Estimasi Benang (${widthCm} x ${lengthCm} cm) — ${draft.title}`);
    console.log(`Lungsin : ${gram.warpEndsTotal} helai, ${gram.warpMeters} m, ${gram.warpGrams} gram`);
    console.log(`Pakan   : ${gram.weftPicksTotal} helai, ${gram.weftMeters} m, ${gram.weftGrams} gram`);
    console.log(`Total   : ${gram.totalGrams} gram`);
    return 0;
  }

  if (cmd === "ekspor-wif") {
    const outPath = getFlag(argv, "-o") ?? "pola-tenun.wif";
    fs.writeFileSync(path.resolve(outPath), exportWif(draft), "utf8");
    console.log(`Diekspor ke WIF 1.1: ${path.resolve(outPath)}`);
    return 0;
  }

  if (cmd === "impor-wif") {
    const outPath = getFlag(argv, "-o") ?? "pola-impor.suri";
    fs.writeFileSync(path.resolve(outPath), serializeSuri(draft), "utf8");
    console.log(`Diimpor ke .suri: ${path.resolve(outPath)}`);
    return 0;
  }

  if (cmd === "kartu-a4") {
    const outPath = getFlag(argv, "-o") ?? "kartu-kerja-atbm-a4.html";
    const html = exportMillimeterCardHtml(draft, fabric, weaveability);
    fs.writeFileSync(path.resolve(outPath), html, "utf8");
    console.log(`Kartu kerja A4 diterbitkan ke: ${path.resolve(outPath)}`);
    return 0;
  }

  console.error(`Perintah tidak dikenal: "${cmd}". Jalankan "suri --help".`);
  return 1;
}
