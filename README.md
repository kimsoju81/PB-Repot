# PB Repot (PBreport) — Sistem Dokumen & Laporan Polis Bantuan

Aplikasi Web Progresif (PWA) pengurusan rekod, borang rasmi, dan rujukan untuk anggota Polis Bantuan yang merangkumi empat modul utama, arkib dokumen dengan sandaran tempatan & Google Drive (`.json`), eksport DOCX/cetakan, serta sokongan pemasangan penuh pada peranti mudah alih, desktop, dan ChromeOS.

## Modul Utama

1. **Buku Poket Polima** — Catatan tugas harian berserta watermark rasmi dan cetakan ISO A6.
2. **Laporan Formal** — Penyediaan surat rasmi insiden & laporan dalaman format A4.
3. **Repot Polis Bantuan** — Borang Repot Polis Bantuan format rasmi PDRM bersaiz A4.
4. **Buku Station Diary** — Catatan Perharian Balai (POL. 40 / PTKPN) dengan susunan melintang.
5. **Arkib & Perpustakaan Rujukan** — Penyimpanan rekod tempatan (`localStorage`), sandaran & pemulihan Google Drive (`.json`) dengan semakan integriti SHA-256, pratonton cetak, muat turun DOCX universal, dan koleksi buku rujukan undang-undang serta PTKPN.
6. **Direktori Pejabat** — Akses pantas ke [Direktori Pejabat (`https://pejabat.org/`)](https://pejabat.org/) terus dari menu utama.

---

## Kemaskini Terkini (29 November 2026)

### 1. Sandaran & Pemulihan Google Drive (`.json`) dalam Modul Arkib
- **Log Masuk Google Pilihan (`src/services/googleAuthService.ts`)**: Menyokong sesi Google Login tanpa menjejaskan kegunaan luar talian. Skop Google Drive (`https://www.googleapis.com/auth/drive.file`) hanya diminta apabila diperlukan dan token akses disimpan dalam memori sahaja (*in-memory*).
- **Eksport ke Peranti & Google Drive (`src/services/googleDriveService.ts`, `src/components/LibraryModal.tsx`)**: Apabila pengguna log masuk dengan Google dan mempunyai sambungan internet, butang **Eksport ke Peranti** menawarkan pilihan untuk menyimpan fail sandaran `.json` terus ke folder `PBreport Sandaran` di Google Drive pengguna (Google Drive sahaja, Kedua-duanya, atau Peranti sahaja) tanpa sebarang kata laluan tambahan atau ID Profil Sandaran.
- **Pulih dari Google Drive & Semakan Integriti (`src/services/storageService.ts`)**: Pengguna boleh memilih dan mengimport fail sandaran `.json` terus daripada Google Drive dengan pengesahan struktur JSON dan `checksum` integriti SHA-256 (format sandaran `v1.3`) serta pengesahan pengguna sebelum menulis ganti data tempatan.
- **Mod Luar Talian Dikekalkan**: Apabila pengguna tidak log masuk Google atau berada di luar talian, semua fungsi eksport dan import `.json` tempatan (`localStorage`) kekal berjalan lancar tanpa ralat.

### 2. Keserasian Pelayan Pratonton & Pembetulan HMR (`server.ts`)
- Menyahaktifkan sambungan WebSocket HMR Vite secara automatik apabila dijalankan di persekitaran Cloud Run (`DISABLE_HMR`, `K_SERVICE`, atau `APP_URL` `.run.app`) bagi mengelakkan ralat `WebSocket closed without opened`.

### 3. Kemaskini Manifest PWA & Pautan Domain
- Mengemas kini `public/manifest.json` dan `public/.well-known/web-app-origin-association` dengan domain pratonton Cloud Run terkini bagi `scope_extensions` dan `related_applications`, label pengendali fail `.json`, serta pintasan terus **Arkib & Sandaran** (`/?module=library`).

---

## Keupayaan Progressive Web App (PWA)

PBreport dibina sebagai PWA lengkap menggunakan `vite-plugin-pwa` (strategi `injectManifest` dengan `src/sw.ts`) dan fail `public/manifest.json` yang dipautkan terus di dalam `<head>` (`index.html`).

### 1. Pemasangan Aplikasi (`Pasang Aplikasi`)
- Butang **Pasang Aplikasi** (`#001F3F`) di halaman utama dan modal Tetapan bersambung terus dengan event pelayar `beforeinstallprompt` (`deferredPrompt.prompt()`).
- Menyembunyikan butang secara automatik apabila aplikasi sudah dipasang atau dijalankan dalam mod `standalone` / `tabbed`.
- Menyediakan modal panduan pemasangan manual (**Menu ⋮ > Pasang aplikasi / Tambah ke skrin utama** atau **Kongsi > Tambah ke Skrin Utama** bagi iOS Safari) untuk pelayar yang tidak mencetuskan `beforeinstallprompt` secara automatik termasuk **ChromeOS**.

### 2. Ahli Web App Manifest (`public/manifest.json`)
- **`display` & `display_override` (`tabbed`)**: Menyokong mod `standalone` sebagai lalai serta mod berbilang tab (`tabbed`, `window-controls-overlay`, `minimal-ui`) bersama konfigurasi `tab_strip` (`home_tab` & `new_tab_button`).
- **`icons`**: Ikon PNG sah `192x192`, `512x512` (`any`), `512x512` (`maskable` dengan zon selamat), `apple-touch-icon.png` (`180x180`), serta `icon.svg`.
- **`screenshots`**: 4 tangkapan skrin rasmi untuk paparan mudah alih (`narrow`: `720x1280`) dan desktop (`wide`: `1280x720`) bagi paparan gedung aplikasi dan dialog pemasangan kaya.
- **`scope_extensions`**: Memperluaskan skop aplikasi merangkumi `pbrepot.ai.studio`, `pejabat.org`, dan domain aplikasi Cloud Run aktif (disokong oleh `public/.well-known/web-app-origin-association`).
- **`related_applications`**: Memetakan rujukan aplikasi web berkaitan (`prefer_related_applications: false`).
- **`iarc_rating_id`**: Kod pensijilan penarafan umur International Age Rating Coalition (IARC).
- **`file_handlers`**: Membolehkan PWA dipasang membuka fail sandaran `.json` (`application/json`) dan nota `.txt` (`text/plain`) terus melalui `window.launchQueue`.
- **`launch_handler`**: Menggunakan `client_mode: ["focus-existing", "auto"]` untuk memfokus tetingkap aplikasi sedia ada tanpa membuka salinan berganda.
- **`protocol_handlers`**: Mendaftarkan skim protokol tersuai `web+pbreport://` untuk pautan terus ke modul (`/?protocol=%s`).
- **`share_target`**: Membolehkan aplikasi menerima teks, tajuk, dan pautan yang dikongsi daripada aplikasi lain terus ke Buku Poket Polima (`/?action=share-target`).
- **`widgets`**: Kad adaptif Windows (`pbreport-summary`) dengan templat `public/widgets/pbreport-template.json` dan data `public/widgets/pbreport-data.json` yang dikemas kini melalui Service Worker.
- **`edge_side_panel`**: Menyokong paparan panel sisi Microsoft Edge (`preferred_width: 400`).
- **`note_taking`**: Mengenal pasti PBreport sebagai aplikasi catatan pantas (`new_note_url: "/?module=polima&action=new-note"`).
- **`shortcuts`**: Pintasan pantas terus ke Buku Poket Polima, Laporan Formal, Repot Polis Bantuan, Buku Station Diary, dan Arkib & Sandaran.

### 3. Keupayaan Service Worker (`src/sw.ts` & `src/services/pwaService.ts`)
- **Sokongan Luar Talian (Offline Caching)**: Pra-cache aset teras serta strategi *network-first* untuk navigasi & API dan *stale-while-revalidate* untuk aset statik.
- **Background Sync API (`sync`)**: Menangguhkan penyegerakan rekod (`pbreport-sync-records`) dan melaksanakannya secara automatik sebaik sahaja sambungan internet kembali stabil.
- **Periodic Background Sync API (`periodicsync`)**: Mengemas kini cache manifest, data widget, dan status sandaran secara berkala di latar belakang (`pbreport-periodic-refresh`).
- **Web Push Notifications API (`push` & `notificationclick`)**: Menyokong notifikasi pop-up sistem walaupun aplikasi tidak dibuka di hadapan.
- **Adaptive Card Widgets API (`widgetinstall`, `widgetresume`, `widgetclick`)**: Mengemas kini kad ringkasan rekod Windows secara langsung.

---

## Pembangunan & Binaan

```bash
# Pasang kebergantungan
npm install

# Jalankan pelayan pembangunan (port 3000)
npm run dev

# Semak jenis TypeScript
npm run lint

# Bina versi produksi (termasuk Service Worker & PWA bundle)
npm run build

# Jalankan pelayan produksi
npm start
```
