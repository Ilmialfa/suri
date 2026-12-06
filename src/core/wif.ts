import { WeaveDraft, YarnColor } from "./types.js";

function hexToWifRgb(hex: string): string {
  const clean = hex.replace(/^#/, "");
  const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
  const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
  const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
  return `${r},${g},${b}`;
}

function wifRgbToHex(rgb: string): string {
  const parts = rgb.split(",").map((x) => Math.max(0, Math.min(255, Number.parseInt(x.trim(), 10) || 0)));
  const r = (parts[0] ?? 0).toString(16).padStart(2, "0").toUpperCase();
  const g = (parts[1] ?? 0).toString(16).padStart(2, "0").toUpperCase();
  const b = (parts[2] ?? 0).toString(16).padStart(2, "0").toUpperCase();
  return `#${r}${g}${b}`;
}

export function exportWif(draft: WeaveDraft): string {
  const shafts = draft.tieUp.length;
  const treadles = draft.tieUp[0]?.length ?? 0;
  const warpTotal = draft.threading.length;
  const weftTotal = draft.treadling.length;

  const colorIdxMap = new Map<string, number>();
  draft.palette.forEach((c, idx) => {
    colorIdxMap.set(c.id, idx + 1);
  });

  const out: string[] = [
    "[WIF]",
    "Version=1.1",
    "Date=2026-12-06",
    "Developers=SURI Nusantara Weaving Compiler",
    "Source Program=suri-weave",
    "Source Version=1.0.0",
    "",
    "[CONTENTS]",
    "COLOR PALETTE=true",
    "TEXT=true",
    "WEAVING=true",
    "COLOR TABLE=true",
    "WARP=true",
    "WEFT=true",
    "THREADING=true",
    "TIEUP=true",
    "TREADLING=true",
    "WARP COLORS=true",
    "WEFT COLORS=true",
    "",
    "[TEXT]",
    `Title=${draft.title}`,
    `Author=${draft.origin} (${draft.category})`,
    "",
    "[WEAVING]",
    `Shafts=${shafts}`,
    `Treadles=${treadles}`,
    "Rising Shed=true",
    "",
    "[COLOR PALETTE]",
    `Entries=${draft.palette.length}`,
    "Form=RGB",
    "Range=0,255",
    "",
    "[COLOR TABLE]",
  ];

  draft.palette.forEach((c, idx) => {
    out.push(`${idx + 1}=${hexToWifRgb(c.hex)}`);
  });

  out.push("", "[WARP]", `Threads=${warpTotal}`, "Units=centimeters", `Spacing=${(2.54 / Math.max(1, draft.epi)).toFixed(3)}`);
  out.push("", "[WEFT]", `Threads=${weftTotal}`, "Units=centimeters", `Spacing=${(2.54 / Math.max(1, draft.ppi)).toFixed(3)}`);

  out.push("", "[THREADING]");
  draft.threading.forEach((shaft, idx) => {
    out.push(`${idx + 1}=${shaft}`);
  });

  out.push("", "[TIEUP]");
  for (let p = 0; p < treadles; p += 1) {
    const lifted: number[] = [];
    for (let s = 0; s < shafts; s += 1) {
      if (draft.tieUp[s]?.[p]) lifted.push(s + 1);
    }
    out.push(`${p + 1}=${lifted.join(",")}`);
  }

  out.push("", "[TREADLING]");
  draft.treadling.forEach((trd, idx) => {
    out.push(`${idx + 1}=${trd}`);
  });

  out.push("", "[WARP COLORS]");
  for (let c = 0; c < warpTotal; c += 1) {
    const colorId = draft.warpColors[c % Math.max(1, draft.warpColors.length)] ?? "";
    out.push(`${c + 1}=${colorIdxMap.get(colorId) ?? 1}`);
  }

  out.push("", "[WEFT COLORS]");
  for (let r = 0; r < weftTotal; r += 1) {
    const colorId = draft.weftColors[r % Math.max(1, draft.weftColors.length)] ?? "";
    out.push(`${r + 1}=${colorIdxMap.get(colorId) ?? 2}`);
  }

  return out.join("\n") + "\n";
}

export function importWif(wifText: string): WeaveDraft {
  const sections = new Map<string, Map<string, string>>();
  let currentSection = "";

  for (const rawLine of wifText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(";")) continue;
    const secMatch = /^\[([^\]]+)\]$/.exec(line);
    if (secMatch) {
      currentSection = secMatch[1]!.toUpperCase();
      if (!sections.has(currentSection)) sections.set(currentSection, new Map());
      continue;
    }
    const eqIdx = line.indexOf("=");
    if (eqIdx > 0 && currentSection) {
      const k = line.slice(0, eqIdx).trim();
      const v = line.slice(eqIdx + 1).trim();
      sections.get(currentSection)!.set(k, v);
    }
  }

  const textSec = sections.get("TEXT");
  const weavingSec = sections.get("WEAVING");
  const warpSec = sections.get("WARP");
  const weftSec = sections.get("WEFT");
  const colorTable = sections.get("COLOR TABLE");
  const thrSec = sections.get("THREADING");
  const tieSec = sections.get("TIEUP");
  const trdSec = sections.get("TREADLING");
  const wcSec = sections.get("WARP COLORS");
  const pcSec = sections.get("WEFT COLORS");

  if (!thrSec || !tieSec || !trdSec) {
    throw new Error("Berkas WIF wajib memuat seksi [THREADING], [TIEUP], dan [TREADLING].");
  }

  const palette: YarnColor[] = [];
  if (colorTable && colorTable.size > 0) {
    const sortedKeys = [...colorTable.keys()].sort((a, b) => Number(a) - Number(b));
    for (const k of sortedKeys) {
      palette.push({
        id: `c${k}`,
        name: `Warna ${k}`,
        hex: wifRgbToHex(colorTable.get(k)!),
      });
    }
  } else {
    palette.push(
      { id: "c1", name: "Tarum", hex: "#1D3557" },
      { id: "c2", name: "Kapas", hex: "#F2EDE2" },
    );
  }

  const warpCount = Number.parseInt(warpSec?.get("Threads") ?? "0", 10) || thrSec.size;
  const weftCount = Number.parseInt(weftSec?.get("Threads") ?? "0", 10) || trdSec.size;

  const threading: number[] = [];
  for (let i = 1; i <= warpCount; i += 1) {
    const val = Number.parseInt(thrSec.get(String(i)) ?? "1", 10) || 1;
    threading.push(Math.max(1, val));
  }

  const treadling: number[] = [];
  for (let i = 1; i <= weftCount; i += 1) {
    const raw = (trdSec.get(String(i)) ?? "1").split(",")[0]!;
    const val = Number.parseInt(raw, 10) || 1;
    treadling.push(Math.max(1, val));
  }

  const declaredShafts = Number.parseInt(weavingSec?.get("Shafts") ?? "0", 10);
  const declaredTreadles = Number.parseInt(weavingSec?.get("Treadles") ?? "0", 10);
  const shaftCount = Math.max(1, declaredShafts, ...threading);
  const treadleCount = Math.max(1, declaredTreadles, ...treadling, tieSec.size);

  const tieUp: number[][] = Array.from({ length: shaftCount }, () =>
    Array.from({ length: treadleCount }, () => 0),
  );
  for (const [trdStr, shaftsStr] of tieSec.entries()) {
    const trd = Number.parseInt(trdStr, 10);
    if (trd < 1 || trd > treadleCount) continue;
    for (const part of shaftsStr.split(",")) {
      const sh = Number.parseInt(part.trim(), 10);
      if (sh >= 1 && sh <= shaftCount) {
        tieUp[sh - 1]![trd - 1] = 1;
      }
    }
  }

  const warpColors: string[] = [];
  for (let i = 1; i <= warpCount; i += 1) {
    const cIdx = Number.parseInt(wcSec?.get(String(i)) ?? "1", 10) || 1;
    warpColors.push(palette[cIdx - 1]?.id ?? palette[0]!.id);
  }

  const weftColors: string[] = [];
  for (let i = 1; i <= weftCount; i += 1) {
    const cIdx = Number.parseInt(pcSec?.get(String(i)) ?? "2", 10) || 2;
    weftColors.push(palette[cIdx - 1]?.id ?? palette[0]!.id);
  }

  return {
    title: textSec?.get("Title") ?? "Impor WIF",
    origin: textSec?.get("Author") ?? "Berkas WIF",
    category: "Tenun ATBM",
    maxFloat: 5,
    epi: 24,
    ppi: 24,
    warpTex: 30,
    weftTex: 40,
    palette,
    threading,
    tieUp,
    treadling,
    warpColors,
    weftColors,
  };
}
