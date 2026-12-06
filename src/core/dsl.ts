import { analyzeWeaveability } from "./physics.js";
import { classifyLoom, computeDrawdown } from "./tensor.js";
import { CompileSuriResult, SuriDiagnostic, WeaveDraft, YarnColor } from "./types.js";

function parseIntArray(raw: string): number[] {
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => {
      if (!/^[0-9]+$/.test(s)) {
        throw new Error(`Nilai bukan bilangan bulat positif: "${s}"`);
      }
      return Number.parseInt(s, 10);
    });
}

function parseIdentArray(raw: string): string[] {
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const DEFAULT_PALETTE: YarnColor[] = [
  { id: "kapas", name: "Kapas Mentah", hex: "#F2EDE2" },
  { id: "tarum", name: "Tarum / Nila", hex: "#1D3557" },
  { id: "mengkudu", name: "Mengkudu", hex: "#8B2626" },
  { id: "emas", name: "Benang Emas / Kunyit", hex: "#B8860B" },
  { id: "soga", name: "Soga Tingi", hex: "#5C3317" },
];

export function parseSuri(source: string): {
  draft: WeaveDraft | null;
  diagnostics: SuriDiagnostic[];
} {
  const diagnostics: SuriDiagnostic[] = [];
  const lines = source.split(/\r?\n/);

  let title = "Pola Tenun Tanpa Judul";
  let origin = "Nusantara";
  let category = "Tenun ATBM";
  let maxFloat = 5;
  let epi = 24;
  let ppi = 24;
  let warpTex = 30;
  let weftTex = 40;
  const palette: YarnColor[] = [];
  let threading: number[] = [];
  let treadling: number[] = [];
  let warpColors: string[] = [];
  let weftColors: string[] = [];
  const tieUpMap = new Map<number, number[]>();

  let hasTenun = false;
  let hasThreading = false;
  let hasTieUp = false;
  let hasTreadling = false;

  let mode: "TOP" | "TENUN" | "PALET" | "IKATAN" = "TOP";

  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineNo = idx + 1;
    const stripped = lines[idx]!.replace(/\/\/.*$/, "").trim();
    if (stripped.length === 0) continue;

    if (mode !== "TOP") {
      if (stripped === "}") {
        mode = "TOP";
        continue;
      }

      if (mode === "TENUN") {
        const m = /^([A-Za-z_]+)\s*:\s*(.+)$/.exec(stripped);
        if (!m) {
          diagnostics.push({
            code: "SUR-P002",
            severity: "error",
            line: lineNo,
            message: `Baris properti TENUN tidak valid: "${stripped}".`,
          });
          continue;
        }
        const key = m[1]!.toLowerCase();
        const rawVal = m[2]!.trim().replace(/,$/, "");
        const strMatch = /^"([^"]*)"$/.exec(rawVal);
        const val = strMatch ? strMatch[1]! : rawVal;
        if (key === "asal") origin = val;
        else if (key === "jenis") category = val;
        else if (key === "batas_float") maxFloat = Math.max(1, Number.parseInt(val, 10) || 5);
        else if (key === "epi") epi = Math.max(4, Number.parseInt(val, 10) || 24);
        else if (key === "ppi") ppi = Math.max(4, Number.parseInt(val, 10) || 24);
        else if (key === "tex_lungsin") warpTex = Math.max(5, Number.parseInt(val, 10) || 30);
        else if (key === "tex_pakan") weftTex = Math.max(5, Number.parseInt(val, 10) || 40);
        continue;
      }

      if (mode === "PALET") {
        const m = /^([A-Za-z0-9_\-]+)\s*:\s*"(#[0-9A-Fa-f]{6})"(?:\s*"([^"]*)")?/.exec(stripped);
        if (!m) {
          diagnostics.push({
            code: "SUR-P002",
            severity: "error",
            line: lineNo,
            message: `Format warna PALET tidak sah: "${stripped}". Gunakan nama: "#RRGGBB".`,
          });
          continue;
        }
        palette.push({
          id: m[1]!,
          hex: m[2]!.toUpperCase(),
          name: m[3] || m[1]!,
        });
        continue;
      }

      if (mode === "IKATAN") {
        const m = /^([0-9]+)\s*:\s*\[([^\]]*)\]$/.exec(stripped);
        if (!m) {
          diagnostics.push({
            code: "SUR-P002",
            severity: "error",
            line: lineNo,
            message: `Format baris IKATAN tidak sah: "${stripped}". Gunakan injakan: [daftar_gun].`,
          });
          continue;
        }
        const treadleNum = Number.parseInt(m[1]!, 10);
        try {
          tieUpMap.set(treadleNum, parseIntArray(m[2]!));
        } catch (err) {
          diagnostics.push({
            code: "SUR-P003",
            severity: "error",
            line: lineNo,
            message: err instanceof Error ? err.message : String(err),
          });
        }
        continue;
      }
    }

    // TOP mode
    const tenunStart = /^TENUN\s+"([^"]+)"\s*\{$/.exec(stripped);
    if (tenunStart) {
      hasTenun = true;
      title = tenunStart[1]!;
      mode = "TENUN";
      continue;
    }

    if (/^PALET\s*\{$/.test(stripped)) {
      mode = "PALET";
      continue;
    }

    if (/^IKATAN\s*\{$/.test(stripped)) {
      hasTieUp = true;
      mode = "IKATAN";
      continue;
    }

    const thrMatch = /^CUCUKAN\s*\[([^\]]*)\]$/.exec(stripped);
    if (thrMatch) {
      hasThreading = true;
      try {
        threading = parseIntArray(thrMatch[1]!);
      } catch (err) {
        diagnostics.push({
          code: "SUR-P003",
          severity: "error",
          line: lineNo,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      continue;
    }

    const trdMatch = /^INJAKAN\s*\[([^\]]*)\]$/.exec(stripped);
    if (trdMatch) {
      hasTreadling = true;
      try {
        treadling = parseIntArray(trdMatch[1]!);
      } catch (err) {
        diagnostics.push({
          code: "SUR-P003",
          severity: "error",
          line: lineNo,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      continue;
    }

    const wcMatch = /^WARNA_LUNGSIN\s*\[([^\]]*)\]$/.exec(stripped);
    if (wcMatch) {
      warpColors = parseIdentArray(wcMatch[1]!);
      continue;
    }

    const pcMatch = /^WARNA_PAKAN\s*\[([^\]]*)\]$/.exec(stripped);
    if (pcMatch) {
      weftColors = parseIdentArray(pcMatch[1]!);
      continue;
    }

    diagnostics.push({
      code: "SUR-P001",
      severity: "error",
      line: lineNo,
      message: `Deklarasi tidak dikenal: "${stripped}".`,
      hint: "Gunakan TENUN, PALET, CUCUKAN, IKATAN, INJAKAN, WARNA_LUNGSIN, atau WARNA_PAKAN.",
    });
  }

  if (mode !== "TOP") {
    diagnostics.push({
      code: "SUR-P001",
      severity: "error",
      line: lines.length,
      message: `Blok ${mode} tidak ditutup kurung kurawal "}".`,
    });
  }

  if (!hasTenun || !hasThreading || !hasTieUp || !hasTreadling) {
    diagnostics.push({
      code: "SUR-P004",
      severity: "error",
      line: 1,
      message: "Berkas .suri wajib memuat TENUN, CUCUKAN, IKATAN, dan INJAKAN.",
    });
    return { draft: null, diagnostics };
  }

  const maxShaftFromThread = threading.length > 0 ? Math.max(...threading) : 1;
  let maxShaftFromTie = 1;
  for (const shafts of tieUpMap.values()) {
    for (const s of shafts) {
      if (s > maxShaftFromTie) maxShaftFromTie = s;
    }
  }
  const shaftCount = Math.max(1, maxShaftFromThread, maxShaftFromTie);
  const maxTreadleFromTie = tieUpMap.size > 0 ? Math.max(...tieUpMap.keys()) : 1;
  const maxTreadleFromList = treadling.length > 0 ? Math.max(...treadling) : 1;
  const treadleCount = Math.max(1, maxTreadleFromTie, maxTreadleFromList);

  // Cek indeks <= 0
  if (threading.some((s) => s < 1)) {
    diagnostics.push({
      code: "SUR-P003",
      severity: "error",
      line: 1,
      message: "Nomor gun/shaft di CUCUKAN wajib >= 1.",
    });
  }
  if (treadling.some((t) => t < 1)) {
    diagnostics.push({
      code: "SUR-P003",
      severity: "error",
      line: 1,
      message: "Nomor injakan/treadle di INJAKAN wajib >= 1.",
    });
  }

  const tieUp: number[][] = Array.from({ length: shaftCount }, () =>
    Array.from({ length: treadleCount }, () => 0),
  );
  for (const [treadleNum, shafts] of tieUpMap.entries()) {
    if (treadleNum < 1) {
      diagnostics.push({
        code: "SUR-P003",
        severity: "error",
        line: 1,
        message: `Nomor injakan IKATAN wajib >= 1 (ditemukan ${treadleNum}).`,
      });
      continue;
    }
    for (const s of shafts) {
      if (s < 1) {
        diagnostics.push({
          code: "SUR-P003",
          severity: "error",
          line: 1,
          message: `Nomor gun di IKATAN injakan ${treadleNum} wajib >= 1.`,
        });
        continue;
      }
      tieUp[s - 1]![treadleNum - 1] = 1;
    }
  }

  const finalPalette = palette.length > 0 ? palette : DEFAULT_PALETTE;
  const defaultWarpId = finalPalette[0]!.id;
  const defaultWeftId = (finalPalette[1] ?? finalPalette[0])!.id;

  const draft: WeaveDraft = {
    title,
    origin,
    category,
    maxFloat,
    epi,
    ppi,
    warpTex,
    weftTex,
    palette: finalPalette,
    threading,
    tieUp,
    treadling,
    warpColors: warpColors.length > 0 ? warpColors : [defaultWarpId],
    weftColors: weftColors.length > 0 ? weftColors : [defaultWeftId],
  };

  return { draft, diagnostics };
}

export function serializeSuri(draft: WeaveDraft): string {
  const lines: string[] = [];
  lines.push(`TENUN "${draft.title}" {`);
  lines.push(`  asal: "${draft.origin}"`);
  lines.push(`  jenis: "${draft.category}"`);
  lines.push(`  batas_float: ${draft.maxFloat}`);
  lines.push(`  epi: ${draft.epi}`);
  lines.push(`  ppi: ${draft.ppi}`);
  lines.push(`  tex_lungsin: ${draft.warpTex}`);
  lines.push(`  tex_pakan: ${draft.weftTex}`);
  lines.push("}");
  lines.push("");

  lines.push("PALET {");
  const maxIdLen = Math.max(...draft.palette.map((p) => p.id.length), 6);
  for (const c of draft.palette) {
    lines.push(`  ${c.id.padEnd(maxIdLen)} : "${c.hex}" "${c.name}"`);
  }
  lines.push("}");
  lines.push("");

  lines.push(`CUCUKAN [${draft.threading.join(", ")}]`);
  lines.push("");

  lines.push("IKATAN {");
  const treadleCount = draft.tieUp[0]?.length ?? 0;
  for (let p = 0; p < treadleCount; p += 1) {
    const lifted: number[] = [];
    for (let s = 0; s < draft.tieUp.length; s += 1) {
      if (draft.tieUp[s]?.[p]) {
        lifted.push(s + 1);
      }
    }
    lines.push(`  ${p + 1}: [${lifted.join(", ")}]`);
  }
  lines.push("}");
  lines.push("");

  lines.push(`INJAKAN [${draft.treadling.join(", ")}]`);
  if (draft.warpColors.length > 0) {
    lines.push(`WARNA_LUNGSIN [${draft.warpColors.join(", ")}]`);
  }
  if (draft.weftColors.length > 0) {
    lines.push(`WARNA_PAKAN [${draft.weftColors.join(", ")}]`);
  }

  return lines.join("\n") + "\n";
}

export function compileSuri(source: string): CompileSuriResult {
  const { draft, diagnostics } = parseSuri(source);
  const parseErrors = diagnostics.some((d) => d.severity === "error");
  if (!draft || parseErrors) {
    return {
      ok: false,
      draft: null,
      fabric: null,
      loomClass: null,
      weaveability: null,
      diagnostics,
    };
  }

  const fabric = computeDrawdown(draft);
  const weaveability = analyzeWeaveability(fabric.cells, draft.maxFloat);
  const loomClass = classifyLoom(draft.tieUp.length);

  for (const u of weaveability.unboundThreads) {
    diagnostics.push({
      code: "SUR-W001",
      severity: "error",
      line: 1,
      message: u.message,
      hint: "Tambahkan titik silang minimal 1 kali pada cucukan atau ikatan.",
    });
  }
  for (const f of weaveability.floatDefects) {
    diagnostics.push({
      code: "SUR-W002",
      severity: "warning",
      line: 1,
      message: f.message,
      hint: "Pecah benang melayang dengan menyisipkan titik ikat di tengah bentang.",
    });
  }

  return {
    ok: !diagnostics.some((d) => d.severity === "error"),
    draft,
    fabric,
    loomClass,
    weaveability,
    diagnostics,
  };
}
