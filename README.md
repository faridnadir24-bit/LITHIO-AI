# LITHIO-AI — Antarmuka Web Simulasi Konseptual SCADA & Hidrometalurgi DES

> **Catatan Kejujuran Riset (Non-Fisik / Simulasi Konseptual):**  
> Aplikasi ini merupakan **purwarupa antarmuka web simulasi konseptual** yang mengadopsi pola visualisasi SCADA (*Supervisory Control and Data Acquisition*) dan *digital twin*. Seluruh pembacaan sensor, tren grafik, prediksi kejenuhan, koefisien difusi (*D*), status *interlock*, dan proyeksi sirkular dihasilkan oleh model simulasi literatur di peramban (*client-side*), **bukan pembacaan sensor maupun aktuator reaktor fisik**, dan belum melewati pengujian laboratorium basah maupun uji TCLP empiris. Istilah *real-time* / osiloskop hanya merujuk pada pembaruan animasi langkah waktu simulasi.

## Kemampuan Simulasi Utama

- **3 Tema Aksesibel WCAG AA (`Obsidian Teal`, `Daylight Lab`, `Arctic Cobalt`)**: Penggantian tema instan dengan kontras warna terverifikasi untuk tampilan layar maupun cetak.
- **Simulasi SCADA & P&ID Konseptual (`Simulasi SCADA & P&ID`)**: Diagram P&ID interaktif (adopsi ISA-5.1) mencakup unit netralisasi `NT-201` sebelum sensor keluaran `AIT-202` dan katup pengaman `XV-201`, osiloskop kurva Hukum Fick Pertama (`J = -D·(dC/dx)` berbasis molar $\text{Li}^+$ dengan asumsi nilai *D*), simulasi tren sensor `pH, EC, suhu` (mengacu pemilihan variabel Song et al., 2025) beserta parameter tambahan konseptual `ORP`, uji gangguan (*Thermal Drift*, *Interlock Trip*), serta ekspor CSV log simulasi.
- **Lab Kinetika Fick & Transfer AI (`Lab Kinetika Fick & Transfer AI`)**: Visualisasi gradien konsentrasi lapisan residu `C(x)`, kurva sapuan termal viskositas DES (2:1 asam sitrat–kolin klorida), skenario ilustratif logam (`Li, Co, Mn, Ni`), serta referensi tolok ukur literatur lintas sistem (`R² = 0,949` dari studi *bioleaching* sebagai hipotesis transfer yang membutuhkan kalibrasi data DES).
- **Indikator Proses & Proyeksi Sirkular (`PP 22/2021 & Proyeksi Sirkular`)**: Memisahkan **indikator operasional larutan** pascanetralisasi (`pH`, `EC`) dari **estimasi simulasi** `Ni` dan acuan baku mutu residu padat `TCLP-B Nikel` (Lampiran XI PP No. 22/2021; bukan hasil uji laboratorium maupun sensor fisik).

## Tech Stack

- **React** 19
- **Vite** 6
- **Lucide React** (`lucide-react`)
- **Vercel** (`vercel.json`)

## Struktur Proyek

- `index.html` — Entry HTML & metadata aplikasi
- `vite.config.js` — Konfigurasi build Vite
- `vercel.json` — Konfigurasi deployment Vercel
- `src/utils/themes.js` — Token tema WCAG AA (`obsidian`, `daylight`, `cobalt`)
- `src/utils/fickModel.js` — Model simulasi difusi Fick I berbasis molar $\text{Li}^+$ (asumsi *D*), viskositas DES, indikator netralisasi `NT-201`, dan acuan TCLP-B Nikel
- `src/components/DigitalTwinPID.jsx` — Diagram P&ID konseptual interaktif (`R-101`, `NT-201`, `AIT-202`, `XV-201`, `TK-901`, dan kotak target uji TCLP terpisah)
- `src/components/FickCharts.jsx` — Grafik SVG simulasi kinetika, tren sensor, profil gradien batas, dan kurva termal
- `src/components/AnalyticsViews.jsx` — Tampilan Lab Kinetika & Matriks Pemisahan Indikator Efluen vs Acuan TCLP
- `src/App.jsx` — Pengendali status simulasi & antarmuka dasbor utama

## Menjalankan Lokal

```bash
npm install
npm run dev
```

## Build Produksi

```bash
npm run build
npm run preview
```
