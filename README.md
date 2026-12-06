# SURI (`.suri`)

**Kompilator Kristalografi Pola Tenun Songket, Lurik & Ulos ke Kertas Kerja Alat Tenun Fisik**

[![Node.js CI](https://github.com/Ilmialfa/suri/actions/workflows/ci.yml/badge.svg)](https://github.com/Ilmialfa/suri/actions/workflows/ci.yml)
[![Lisensi: MIT](https://img.shields.io/badge/Lisensi-MIT-1D3557.svg)](LICENSE)

SURI (diambil dari nama sisir alat tenun tradisional Melayu) adalah kompilator pola tenun dua arah, penganalisis cacat *float* fisik, kalkulator gramasi benang, serta generator standar industri **WIF 1.1** dan **Kartu Kerja ATBM A4** untuk Songket Siak/Palembang, Lurik Jawa, dan Ulos Batak.

**Studio Tenun Interaktif:** [suri-weave.vercel.app](https://suri-weave.vercel.app)

---

## Kemampuan Inti

1. **Mesin Tensor Boolean Dua Arah (`src/core/tensor.ts`):**
   - **Maju:** Mengompilasi skema `CUCUKAN` ($T$), `IKATAN` ($U$), dan `INJAKAN` ($D$) ke matriks anyaman kain $F = (D \cdot U^T) \cdot T^T$.
   - **Dekomposisi Balik Eksak (`factorizeFabric`):** Lukis motif kain langsung di kanvas 4 kuadran -> mesin menfaktorisasi matriks biner secara otomatis untuk mencari jumlah *gun/shaft* minimum matematis (`4-shaft`, `8-shaft`, atau klasifikasi `songket-lidi`) dengan rekonstruksi balik tanpa kehilangan satu titik pun.
2. **Pemeriksa Kelayakan Tenun Fisik (`src/core/physics.ts`):**
   - Memindai panjang *float* benang lungsin maupun pakan **secara siklik lintas batas pengulangan** (`SUR-W002`) dan menandai benang lepas tanpa silangan (`SUR-W001`) sebelum sehelai benang pun dipotong.
   - Menghitung rasio kepadatan silangan (*interlacement %*) serta kebutuhan berat benang (`gram`) dan panjang (`meter`) berdasarkan ukuran kain, kerapatan `EPI`/`PPI`, dan ukuran benang (`Tex`).
3. **Standar Internasional `.WIF` 1.1 & Kartu Kerja ATBM A4:**
   - Impor/ekspor timbal-balik berkas **Weaving Information File (`.wif`)** yang kompatibel dengan perangkat lunak tenun industri.
   - Cetak 1 halaman A4 siap bawa ke alat tenun kayu bukan mesin.

---

## Pustaka Motif Nusantara Bawaan (`examples/`)

- `01-songket-siak-pucuk-rebung.suri` — Tenun Songket Siak: Pucuk Rebung (Riau, 8-gun)
- `02-songket-palembang-bintang.suri` — Songket Palembang: Bintang Berantai (Sumsel, 8-gun)
- `03-lurik-jawa-kepar.suri` — Lurik Jawa: Kepar 2/2 Soga (Klaten/DIY, 4-gun)
- `04-ulos-batak-ragidup.suri` — Ulos Batak: Ragidup Geometri (Sumut, 6-gun)
- `05-uji-cacat-float.suri` — Studi Kasus Cacat Float Panjang & Benang Lepas + versi perbaikannya

---

## Menjalankan Secara Lokal & CLI

```bash
git clone https://github.com/Ilmialfa/suri.git
cd suri
npm install
npm test
npm run build
```

Pemakaian CLI `suri`:

```bash
# 1. Periksa kelayakan tenun fisik & deteksi float siklik
node bin/suri.mjs periksa examples/01-songket-siak-pucuk-rebung.suri

# 2. Dekomposisi balik matriks untuk mencari kebutuhan gun minimum ATBM
node bin/suri.mjs faktorisasi examples/01-songket-siak-pucuk-rebung.suri

# 3. Hitung kebutuhan berat & panjang benang (gram & meter)
node bin/suri.mjs gramasi examples/01-songket-siak-pucuk-rebung.suri --lebar 110 --panjang 200

# 4. Ekspor ke standar internasional WIF 1.1 atau impor kembali ke .suri
node bin/suri.mjs ekspor-wif examples/01-songket-siak-pucuk-rebung.suri -o siak.wif
node bin/suri.mjs impor-wif siak.wif -o siak-impor.suri

# 5. Terbitkan Kartu Kerja ATBM 1 halaman A4 siap cetak
node bin/suri.mjs kartu-a4 examples/01-songket-siak-pucuk-rebung.suri -o kartu-siak.html
```

---

## Arsitektur Rp 0 ($0 Forever)

Seluruh kode sumber ditulis dengan TypeScript murni tanpa ketergantungan runtime (`dependencies: {}`). Studio web dikompilasi menjadi aset statis oleh Vite dan berjalan penuh di peramban pengguna tanpa server atau basis data berbayar.

---

## Lisensi

[MIT](LICENSE) &copy; 2026 M. Ilmi Alfaridzi (`@Ilmialfa`)
