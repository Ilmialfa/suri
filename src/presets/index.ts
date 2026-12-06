export interface SuriPreset {
  id: string;
  label: string;
  region: string;
  expectedStatus: "AMAN" | "PERINGATAN" | "CACAT";
  summary: string;
  source: string;
  fixedSource?: string;
}

const PRESET_1_SIAK = `TENUN "Songket Siak: Pucuk Rebung" {
  asal: "Siak Sri Indrapura, Riau"
  jenis: "Songket 8-Gun"
  batas_float: 5
  epi: 28
  ppi: 26
  tex_lungsin: 30
  tex_pakan: 45
}

PALET {
  tarum    : "#1D3557" "Biru Tarum"
  emas     : "#B8860B" "Benang Emas"
  mengkudu : "#8B2626" "Merah Mengkudu"
  kapas    : "#F2EDE2" "Kapas Mentah"
}

CUCUKAN [1, 2, 3, 4, 5, 6, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1]

IKATAN {
  1: [1, 2, 5, 7]
  2: [2, 3, 6, 8]
  3: [3, 4, 7, 1]
  4: [4, 5, 8, 2]
  5: [5, 6, 1, 3]
  6: [6, 7, 2, 4]
  7: [7, 8, 3, 5]
  8: [8, 1, 4, 6]
}

INJAKAN [1, 2, 3, 4, 5, 6, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1]
WARNA_LUNGSIN [tarum, tarum, tarum, tarum, tarum, tarum, emas, emas, emas, emas, tarum, tarum, tarum, tarum, tarum, tarum]
WARNA_PAKAN   [emas, emas, mengkudu, mengkudu, kapas, kapas, emas, emas, emas, emas, kapas, kapas, mengkudu, mengkudu, emas, emas]
`;

const PRESET_2_PALEMBANG = `TENUN "Songket Palembang: Bintang Berantai" {
  asal: "Palembang, Sumatera Selatan"
  jenis: "Songket 8-Gun"
  batas_float: 6
  epi: 30
  ppi: 28
  tex_lungsin: 32
  tex_pakan: 50
}

PALET {
  mengkudu : "#8B2626" "Merah Mengkudu"
  emas     : "#B8860B" "Benang Emas"
  soga     : "#5C3317" "Soga Tingi"
  kapas    : "#F2EDE2" "Kapas Mentah"
}

CUCUKAN [1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2]

IKATAN {
  1: [1, 2, 3, 6]
  2: [2, 3, 4, 7]
  3: [3, 4, 5, 8]
  4: [4, 5, 6, 1]
  5: [5, 6, 7, 2]
  6: [6, 7, 8, 3]
  7: [7, 8, 1, 4]
  8: [8, 1, 2, 5]
}

INJAKAN [1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2]
WARNA_LUNGSIN [mengkudu, mengkudu, mengkudu, emas, emas, mengkudu, mengkudu, emas, mengkudu, mengkudu, emas, emas, mengkudu, mengkudu]
WARNA_PAKAN   [emas, emas, kapas, emas, emas, mengkudu, mengkudu, emas, mengkudu, mengkudu, emas, emas, kapas, emas]
`;

const PRESET_3_LURIK = `TENUN "Lurik Jawa: Kepar 2/2 Soga" {
  asal: "Pedan, Klaten, Jawa Tengah"
  jenis: "ATBM 4-Gun Kepar"
  batas_float: 4
  epi: 24
  ppi: 24
  tex_lungsin: 30
  tex_pakan: 30
}

PALET {
  soga  : "#5C3317" "Cokelat Soga"
  kapas : "#F2EDE2" "Kapas Mentah"
  tarum : "#1D3557" "Biru Tarum"
  emas  : "#B8860B" "Kunyit Tua"
}

CUCUKAN [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4]

IKATAN {
  1: [1, 2]
  2: [2, 3]
  3: [3, 4]
  4: [4, 1]
}

INJAKAN [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4]
WARNA_LUNGSIN [soga, soga, soga, soga, kapas, kapas, tarum, tarum, tarum, tarum, kapas, kapas, soga, soga, emas, emas]
WARNA_PAKAN   [soga, soga, kapas, kapas, soga, soga, tarum, tarum, tarum, tarum, soga, soga, kapas, kapas, emas, emas]
`;

const PRESET_4_ULOS = `TENUN "Ulos Batak: Ragidup Geometri" {
  asal: "Toba, Sumatera Utara"
  jenis: "Tenun 6-Gun"
  batas_float: 4
  epi: 26
  ppi: 24
  tex_lungsin: 36
  tex_pakan: 42
}

PALET {
  soga     : "#5C3317" "Hitam Soga"
  mengkudu : "#8B2626" "Merah Mengkudu"
  kapas    : "#F2EDE2" "Putih Kapas"
}

CUCUKAN [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6]

IKATAN {
  1: [1, 2, 4]
  2: [2, 3, 5]
  3: [3, 4, 6]
  4: [4, 5, 1]
  5: [5, 6, 2]
  6: [6, 1, 3]
}

INJAKAN [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6]
WARNA_LUNGSIN [soga, soga, mengkudu, mengkudu, kapas, kapas, mengkudu, mengkudu, soga, soga, kapas, kapas, mengkudu, mengkudu, soga, soga]
WARNA_PAKAN   [kapas, soga, mengkudu, mengkudu, kapas, soga, mengkudu, mengkudu, kapas, soga, soga, kapas, mengkudu, mengkudu, soga, kapas]
`;

const PRESET_5_CACAT = `TENUN "Studi Kasus: Cacat Float Panjang & Benang Lepas" {
  asal: "Uji Fisik ATBM"
  jenis: "Motif Belum Diikat"
  batas_float: 4
  epi: 24
  ppi: 24
  tex_lungsin: 30
  tex_pakan: 45
}

PALET {
  tarum    : "#1D3557" "Biru Tarum"
  mengkudu : "#8B2626" "Merah Mengkudu"
  emas     : "#B8860B" "Benang Emas"
}

// Gun 1 tidak pernah diangkat -> benang lungsin pertama mengapung bebas!
// Injakan 1-3 mengangkat gun 2..6 sekaligus -> pakan/lungsin melayang > 4 helai!
CUCUKAN [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2]

IKATAN {
  1: [2, 3, 4, 5, 6]
  2: [2, 3, 4, 5]
  3: [3, 4, 5, 6]
  4: [2, 4, 6]
}

INJAKAN [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 1, 2]
WARNA_LUNGSIN [tarum, emas]
WARNA_PAKAN   [mengkudu, emas]
`;

const PRESET_5_FIXED = `TENUN "Studi Kasus: Setelah Diikat Aman (Anti-Float)" {
  asal: "Uji Fisik ATBM (Terperbaiki)"
  jenis: "ATBM 6-Gun Aman"
  batas_float: 4
  epi: 24
  ppi: 24
  tex_lungsin: 30
  tex_pakan: 45
}

PALET {
  tarum    : "#1D3557" "Biru Tarum"
  mengkudu : "#8B2626" "Merah Mengkudu"
  emas     : "#B8860B" "Benang Emas"
}

CUCUKAN [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2]

IKATAN {
  1: [1, 3, 5]
  2: [2, 4, 6]
  3: [1, 4, 5]
  4: [2, 3, 6]
}

INJAKAN [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4]
WARNA_LUNGSIN [tarum, emas]
WARNA_PAKAN   [mengkudu, emas]
`;

export const SURI_PRESETS: SuriPreset[] = [
  {
    id: "01-songket-siak-pucuk-rebung",
    label: "01. Songket Siak: Pucuk Rebung (8-Gun)",
    region: "Riau",
    expectedStatus: "AMAN",
    summary: "Pola belah ketupat pucuk rebung simetris 8-gun tarum & benang emas.",
    source: PRESET_1_SIAK,
  },
  {
    id: "02-songket-palembang-bintang",
    label: "02. Songket Palembang: Bintang Berantai (8-Gun)",
    region: "Sumatera Selatan",
    expectedStatus: "AMAN",
    summary: "Kristalografi bintang berpusat mengkudu dan kunyit emas 8-gun.",
    source: PRESET_2_PALEMBANG,
  },
  {
    id: "03-lurik-jawa-kepar",
    label: "03. Lurik Jawa: Kepar 2/2 Soga (4-Gun)",
    region: "Jawa Tengah / DIY",
    expectedStatus: "AMAN",
    summary: "Anyaman kepar 2/2 paling kokoh untuk alat tenun rakyat 4-gun dengan lajur warna soga.",
    source: PRESET_3_LURIK,
  },
  {
    id: "04-ulos-batak-ragidup",
    label: "04. Ulos Batak: Ragidup Geometri (6-Gun)",
    region: "Sumatera Utara",
    expectedStatus: "AMAN",
    summary: "Motif ulos simetri 6-gun dengan garis tepi soga, mengkudu, dan kapas.",
    source: PRESET_4_ULOS,
  },
  {
    id: "05-uji-cacat-float",
    label: "05. Uji Cacat: Float Panjang & Benang Lepas",
    region: "Simulasi Fisik",
    expectedStatus: "CACAT",
    summary: "Mengandung benang lungsin tak terikat (SUR-W001) dan float melebihi 4 helai (SUR-W002).",
    source: PRESET_5_CACAT,
    fixedSource: PRESET_5_FIXED,
  },
];

export function getSuriPresetById(id: string): SuriPreset | undefined {
  return SURI_PRESETS.find((p) => p.id === id);
}
