# BLUEPRINT — SURI (`.suri`)

**Kompilator Kristalografi Pola Tenun Songket, Lurik & Anyaman ke Kertas Kerja Alat Tenun Fisik**  
Oleh M. Ilmi Alfaridzi (`@Ilmialfa`)

---

## 1. Visi Produk & Diferensiasi Mutlak

Tenun Songket Melayu Siak/Minang/Palembang, Ulos Batak, Lurik Jawa, dan Ikat menyimpan struktur aljabar biner dan kristalografi grup simetri bidang (*wallpaper group* & matriks kartu berlubang). Namun di lapangan:

1. Dokumentasi motif tua kerap punah ketika penenun sepuh tiada, karena pola visual kain tidak langsung tersedia sebagai urutan cucukan (*threading*) dan injakan kaki (*treadling*) pada alat tenun bukan mesin (**ATBM**).
2. Perajin atau desainer muda sering menggambar motif baru secara visual tanpa menyadari cacat fisik: benang lungsin/pakan melayang terlalu panjang (*float defect*, mudah tersangkut & putus saat kain dicuci/dipakai) atau benang yang sama sekali tidak terikat (*unbound thread*).

**SURI (`.suri`)** memecahkan seluruh alur kerja kriya tenun secara dua arah:
- **Kompilasi Maju & Dekomposisi Balik Matriks Biner:** Tulis `.suri` atau edit cucukan/ikatan/injakan untuk melihat kain, **atau** lukis motif langsung di kanvas tenun sehingga mesin menfaktorisasi matriks biner secara eksak untuk mencari jumlah *gun/shaft* minimum (`4-shaft`, `8-shaft`, atau klasifikasi `songket-lidi`) sekaligus menyusun skema `CUCUKAN`, `IKATAN`, dan `INJAKAN` otomatis.
- **Pemeriksa Kelayakan Tenun Fisik (*Physical Weaveability Checker*):** Mendeteksi cacat *float* siklik lintas tepi pengulangan motif (`SUR-W002`) dan benang lepas tak terikat (`SUR-W001`), serta menghitung rasio keterikatan struktural (*interlacement %*) dan gramasi kebutuhan benang emas/katun (`gram` & `meter`).
- **Pertukaran Standar Industri Tekstil `.WIF` 1.1 & Kartu Kerja A4:** Ekspor-impor penuh berkas standar dunia **Weaving Information File (`.wif`)**, dan cetak kartu kerja milimeter blok 1 halaman A4 siap bawa ke alat tenun kayu fisik.

---

## 2. Arsitektur Sistem & Struktur Direktori

```text
04-suri/
├── BLUEPRINT.md
├── README.md
├── CHANGELOG.md
├── LICENSE
├── package.json
├── tsconfig.json
├── tsconfig.cli.json
├── tsconfig.test.json
├── vite.config.ts
├── vercel.json
├── index.html
├── grammar/
│   └── suri.ebnf
├── bin/
│   └── suri.mjs
├── examples/
│   ├── 01-songket-siak-pucuk-rebung.suri
│   ├── 02-songket-palembang-bintang.suri
│   ├── 03-lurik-jawa-kepar.suri
│   ├── 04-ulos-batak-ragidup.suri
│   └── 05-uji-cacat-float.suri
├── src/
│   ├── core/
│   │   ├── types.ts
│   │   ├── tensor.ts
│   │   ├── physics.ts
│   │   ├── dsl.ts
│   │   ├── wif.ts
│   │   ├── index.ts
│   │   └── exporters/
│   │       └── millimeter-card.ts
│   ├── presets/
│   │   └── index.ts
│   ├── cli/
│   │   └── main.ts
│   └── web/
│       ├── style.css
│       ├── url-state.ts
│       ├── stage-svg.ts
│       ├── renderers.ts
│       └── main.ts
├── tests/
│   ├── tensor-factorization.test.ts
│   ├── physics-grammage.test.ts
│   ├── dsl-wif.test.ts
│   ├── presets-exporters.test.ts
│   ├── cli.test.ts
│   └── anti-slop.test.ts
└── scripts/
    └── publish.ps1
```

---

## 3. Spesifikasi Matematika, Algoritma & Kasus Ekstrem

### 3.1 Perkalian Tensor Boolean (Maju)
Diberikan:
- Matriks cucukan $T \in \{0,1\}^{W \times S}$ (`1` jika benang lungsin $c$ terpasang pada *gun/shaft* $s$, 1-*shaft* per benang),
- Matriks ikatan (*tie-up*) $U \in \{0,1\}^{S \times P}$ (`1` jika *shaft* $s$ terhubung ke injakan *treadle* $p$),
- Matriks injakan (*treadling*) $D \in \{0,1\}^{H \times P}$ (`1` jika baris pakan $r$ menginjak *treadle* $p$).

Matriks struktur tenunan kain (*drawdown*) $F \in \{0,1\}^{H \times W}$ (`1` = benang lungsin di atas, `0` = benang pakan di atas) dihitung dalam semiring Boolean $(\{0,1\}, \lor, \land)$:
$$F_{r,c} = \bigvee_{p=1}^{P} \bigvee_{s=1}^{S} \bigl( D_{r,p} \land U_{s,p} \land T_{c,s} \bigr)$$

### 3.2 Dekomposisi / Faktorisasi Matriks Balik (Otomatis Minimal *Shaft*)
Diberikan matriks kain $F \in \{0,1\}^{H \times W}$ hasil lukisan piksel di kanvas:
1. Setiap kolom $c \in \{0,\dots,W-1\}$ dipetakan ke vektor bit unik. Himpunan tanda kolom unik $\{k_1, \dots, k_{S_{\min}}\}$ secara matematis merupakan jumlah *gun/shaft* **minimum mutlak** $S_{\min}$ yang dibutuhkan untuk menenun kolom-kolom $F$ pada skema *straight/point/skip threading* ($1$-*shaft* per benang).
2. Setiap baris $r \in \{0,\dots,H-1\}$ dipetakan ke vektor bit unik (terproyeksi terhadap $S_{\min}$ wakil kolom). Himpunan vektor baris unik $\{b_1, \dots, b_{P_{\min}}\}$ menghasilkan jumlah injakan minimum $P_{\min}$.
3. Entri matriks ikatan $U_{s,p} = 1$ jika dan hanya jika wakil kolom $s$ bernilai `1` pada wakil baris $p$.
4. Teorema rekonstruksi eksak: `computeDrawdown(factorizeFabric(F)) === F` untuk matriks biner berdimensi sebarang!
5. Klasifikasi alat fisik ATBM:
   - $S_{\min} \le 4$: **`4-shaft`** (ATBM standar rakyat)
   - $5 \le S_{\min} \le 8$: **`8-shaft`** (ATBM Songket multi-gun)
   - $S_{\min} > 8$: **`songket-lidi`** (butuh ikat lidi / *drawloom* bantu atau penyederhanaan motif)

### 3.3 Analisis *Float* Siklik & Gramasi Benang
- Karena kain merupakan pengulangan periodik pada sumbu lungsin dan pakan, pemeriksaan panjang *float* pada setiap baris dan kolom dilakukan **secara siklik** (*wrap-around*). Misalnya `1 1 0 0 1 1` pada batas pengulangan membentuk *float* panjang `4`!
- Estimasi kebutuhan benang (per meter atau ukuran kain $W_{\text{cm}} \times L_{\text{cm}}$):
  $$\text{TotalBenangLungsin} = \lceil W_{\text{cm}} / 2.54 \times \text{EPI} \rceil, \quad L_{\text{lungsin,m}} = \text{TotalBenangLungsin} \times \frac{L_{\text{cm}}}{100} \times (1 + f_{\text{kerut}} + f_{\text{buang}})$$
  $$\text{Berat (gram)} = \frac{L_{\text{m}} \times \text{Tex}}{1000}$$

### 3.4 Daftar 12 Kasus Ekstrem (Edge Cases)
1. Motif kosong/polos seluruhnya `0` atau seluruhnya `1` -> terdeteksi sebagai benang lepas (`SUR-W001`) dengan 1 *shaft* degeneratif.
2. *Float* melampaui batas saat menyeberangi tepi kanan-kiri atau atas-bawah pengulangan (*cyclic wrap-around float*).
3. Kain tenun polos (*plain weave* 1/1) memfaktorisasi tepat ke `2` *shaft* dan `2` *treadle*.
4. Kain kepar 2/2 simetris memfaktorisasi tepat ke `4` *shaft*.
5. Lukisan acak kompleks $>8$ kolom unik otomatis diklasifikasikan sebagai `songket-lidi` beserta saran reduksi.
6. Rekonstruksi balik (*round-trip*) `computeDrawdown(factorizeFabric(M)) === M` untuk semua matriks $H \times W$.
7. Indeks *shaft* atau *treadle* di `.suri` di luar batas `[1..N]` (`SUR-P003`).
8. Baris atau kolom kosong saat dimensi kain 0.
9. Berkas `.wif` 1.1 dengan bagian `[TIEUP]` multi-nilai (`1=1,2,5`) dan indeks 1-based ke warna RGB `(0..255)` -> `#RRGGBB`.
10. Pewarnaan garis bergantian lungsin & pakan (lurik/kotak) yang memunculkan pola warna meski anyaman dasarnya kepar 2/2 sederhana.
11. Pewakilan ukuran kanvas ponsel `375px` agar kisi milimeter tetap tajam dan tidak menimbulkan luapan halaman.
12. Pengujian serialisasi `.suri` -> parse -> serialisasi bersifat idempoten.

---

## 4. Desain Visual & Prinsip Ruang Lega (Anti-Sempit & 0% AI Slop)

- **Mazhab Visual:** *Kertas Kotak Milimeter Blok Kriya & Pigmen Pewarna Alam Nusantara*.
- **Palet Pigmen Eksak:**
  - Kertas kapas mentah (latar utama): `#F2EDE2`
  - Linen krem halus (latar sekunder): `#E9E2D2`
  - Biru tarum / nila (lungsin & aksi primer): `#1D3557`
  - Merah mengkudu (cacat *float* & sumbu batas kuadran): `#8B2626`
  - Kuning kunyit tua / benang emas (aksen songket): `#B8860B`
  - Cokelat soga tingi (teks utama & pakan tua): `#5C3317`
  - Garis milimeter halus: `#CFC5B2`
- **Tipografi:** `Fraunces` (judul kriya) + `Fragment Mono` (kisi, angka, `.suri`, `.WIF`, dengan `font-variant-numeric: tabular-nums`).
- **Arsitektur Tata Ruang:** Halaman tunggal terpusat (`max-width: 1180px`) yang lapang dan tenang — **bukan** bilah editor kode sempit di samping. Meja tenun 4 kuadran menjadi pusat panggung di atas kertas kapas, diikuti satu baris ringkas pembacaan fisik, serta laci tab tenang di bawah. Nol `box-shadow`, nol `backdrop-filter`, nol gradien, nol lencana kapsul dekoratif.

---

## 5. Strategi Infrastruktur Rp 0 ($0 Forever)

Seluruh kompilator tensor Boolean, faktorisasi matriks, analizer *float*, parser `.WIF`, generator kartu A4, dan Web Studio berjalan 100% statis di sisi klien/CLI tanpa server, tanpa database, dan tanpa biaya apa pun.
