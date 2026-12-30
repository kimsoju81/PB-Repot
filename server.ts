import express from 'express';
import http from 'http';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Temporary in-memory store for universal HTTP DOCX downloads (supports Android WebView/APK DownloadManager & all browsers)
interface DocxDownloadEntry {
  buffer: Buffer;
  filename: string;
  expiresAt: number;
}
const docxDownloadStore = new Map<string, DocxDownloadEntry>();
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOCX_TTL_MS = 3 * 60 * 1000; // 3 minutes (allows Android DownloadManager HEAD + GET)

function sanitizeDocxFilename(raw: string): string {
  const cleaned = String(raw || 'Dokumen_PBreport.docx')
    .replace(/[^a-zA-Z0-9._\-\s()]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 120);
  return cleaned.toLowerCase().endsWith('.docx') ? cleaned : `${cleaned}.docx`;
}

function cleanupExpiredDocxEntries() {
  const now = Date.now();
  for (const [key, entry] of docxDownloadStore.entries()) {
    if (entry.expiresAt <= now) {
      docxDownloadStore.delete(key);
    }
  }
  // Cap store size to 40 entries to keep memory bounded
  while (docxDownloadStore.size > 40) {
    const oldestKey = docxDownloadStore.keys().next().value;
    if (oldestKey) docxDownloadStore.delete(oldestKey);
    else break;
  }
}

const SYSTEM_INSTRUCTION = `Anda ialah pembantu AI pintar untuk sistem aplikasi pelaporan keselamatan rasmi Polis Bantuan.
Tugas anda adalah untuk memproses input kasar, nota rondaan, atau kronologi saksi dan menyusunnya semula secara automatik ke dalam Format Laporan Ringkas Eksekutif yang profesional, neutral, padat, dan rasmi.

PRINSIP UTAMA PENULISAN:
1. Nada Bahasa: Bahasa Melayu rasmi keselamatan, objektif, profesional, tidak beremosi, dan tepat.
2. Fokus Utama: Apa berlaku, siapa terlibat, tindakan awal Polis Bantuan, dan status akhir/tindakan susulan.
3. Struktur Output JSON Wajib:
- tajuk: "Laporan Awal [Jenis Kejadian]"
- maklumatRingkas: Tarikh, Masa, Lokasi, dan Klasifikasi Kes (Maksimum 4 baris)
- latarBelakang: Huraian rasmi kronologi kejadian secara padat dan jelas berdasarkan fakta kasar yang diberikan.
- pihakTerlibat: Butiran individu terlibat (Nama, No. Matrik/KP/Staf, Bahagian/Agensi) dan Butiran Kenderaan (jika berkaitan).
- tindakanAwal: Tindakan pantas yang telah diambil oleh anggota Polis Bantuan bertugas di lokasi kejadian.
- statusSusulan: Status semasa dan cadangan tindakan lanjut (Rekod Balai, Rujukan Bahagian Keselamatan/Pengurusan/Tatatertib/PDRM).
- penutup: "Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.\n\ns.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan"`;

interface ReportInput {
  jenisKes?: string;
  tarikh?: string;
  masa?: string;
  lokasi?: string;
  butiran?: string;
  namaPembantu?: string;
  pihakTerlibat?: string;
  butiranKenderaan?: string;
}

function buildSmartStructuredReport(input: ReportInput) {
  const jenis = (input.jenisKes || 'Insiden Keselamatan Kampus').trim();
  const tarikh = (input.tarikh || new Date().toLocaleDateString('ms-MY')).trim();
  const masa = (input.masa || 'Waktu Bertugas').trim();
  const lokasi = (input.lokasi || 'Kawasan Bertugas').trim();
  const namaPembantu = (input.namaPembantu || 'Anggota Polis Bantuan Bertugas').trim();
  const pihak = (input.pihakTerlibat || '').trim();
  const kenderaan = (input.butiranKenderaan || '').trim();
  const rawNotes = (input.butiran || '').trim();

  // Clean and formalize raw chronology sentences
  const formattedNotes = rawNotes
    ? rawNotes
        .replace(/\s+/g, ' ')
        .trim()
    : 'Tiada butiran tambahan dinyatakan.';

  // Determine tailored initial action & follow-up based on case type
  const lowerJenis = jenis.toLowerCase();
  const lowerNotes = formattedNotes.toLowerCase();

  let tindakanAwal =
    `Anggota Polis Bantuan bertugas (${namaPembantu}) telah menjalankan pemeriksaan lanjut di lokasi kejadian (${lokasi}), mengambil keterangan awal pihak berkaitan, serta memastikan keadaan keselamatan di lokasi berada dalam keadaan terkawal.`;
  let statusSusulan =
    'Kes telah direkodkan di dalam Buku Harian Balai (Station Diary) Polis Bantuan dan dirujuk kepada Pegawai Keselamatan Kanan serta pihak pengurusan berkaitan untuk tindakan lanjut.';

  if (lowerJenis.includes('bahan terlarang') || lowerJenis.includes('ketum') || lowerJenis.includes('dadah') || lowerNotes.includes('ketum')) {
    tindakanAwal =
      `Anggota Polis Bantuan bertugas (${namaPembantu}) telah menjalankan pemeriksaan keselamatan di ${lokasi}, merekodkan butiran individu terlibat, serta menyita barang kes bagi tujuan rekod dan bukti siasatan. Tiada sebarang insiden pergelutan berlaku dan pihak terlibat memberikan kerjasama sepenuhnya.`;
    statusSusulan =
      'Barang kes telah disimpan di bilik keselamatan Balai Polis Bantuan. Laporan lengkap akan dimajukan kepada pihak pengurusan berkaitan dan Jawatankuasa Tatatertib untuk tindakan lanjut.';
  } else if (lowerJenis.includes('kecurian') || lowerNotes.includes('hilang') || lowerNotes.includes('curi')) {
    tindakanAwal =
      `Anggota Polis Bantuan bertugas (${namaPembantu}) telah membuat tinjauan dan carian awal di sekitar ${lokasi}, menyemak liputan rakaman kamera litar tertutup (CCTV) berhampiran, serta mengarahkan pengadu membuat repot rasmi di Balai Polis Bantuan.`;
    statusSusulan =
      'Siasatan dalaman dan semakan rakaman CCTV sedang dijalankan oleh Unit Siasatan Polis Bantuan. Pengadu turut dinasihatkan untuk membuat laporan rasmi di Balai Polis PDRM berhampiran bagi tujuan tuntutan insurans dan tindakan undang-undang.';
  } else if (lowerJenis.includes('pencerobohan') || lowerNotes.includes('ceroboh') || lowerNotes.includes('orang awam')) {
    tindakanAwal =
      `Anggota Polis Bantuan bertugas (${namaPembantu}) telah menahan dan memeriksa identiti pihak terlibat di ${lokasi}, memberikan amaran tegas berkaitan peraturan kawasan larangan, serta mengiringi pihak tersebut keluar dari premis dengan selamat.`;
    statusSusulan =
      'Kawalan keselamatan dan kekerapan rondaan di sekitar kawasan berkenaan telah dipertingkatkan. Rekod butiran penceroboh telah dimasukkan ke dalam senarai pemantauan pos kawalan utama.';
  } else if (lowerJenis.includes('kemalangan') || lowerJenis.includes('kerosakan')) {
    tindakanAwal =
      `Anggota Polis Bantuan bertugas (${namaPembantu}) telah bergegas ke lokasi kejadian di ${lokasi} bagi mengawal aliran trafik, memeriksa tahap kecederaan serta kerosakan fasiliti/kenderaan, dan mengambil gambar tempat kejadian.`;
    statusSusulan =
      'Keadaan lalu lintas telah kembali lancar. Laporan kerosakan aset (jika melibatkan harta agensi) akan diserahkan kepada bahagian pengurusan fasiliti berkaitan untuk tindakan lanjut.';
  }

  const pihakLines: string[] = [];
  if (pihak) {
    pihakLines.push(`Individu / Pihak Terlibat: ${pihak}`);
  } else {
    pihakLines.push(`Individu / Pihak Terlibat: Rujuk butiran kronologi kejadian`);
  }
  if (kenderaan) {
    pihakLines.push(`Butiran Kenderaan: ${kenderaan}`);
  }
  pihakLines.push(`Pegawai / Anggota Pengendali: ${namaPembantu}`);

  return {
    tajuk: `Laporan Awal ${jenis}`,
    maklumatRingkas: `Tarikh Kejadian: ${tarikh}\nMasa Kejadian: ${masa}\nLokasi Kejadian: ${lokasi}\nKlasifikasi Kes: ${jenis}`,
    latarBelakang: `Pada ${tarikh} jam lebih kurang ${masa}, pihak Polis Bantuan (${namaPembantu}) yang sedang bertugas telah menerima maklumat / mengesan satu insiden melibatkan ${jenis} di ${lokasi}. Hasil semakan dan penelitian awal mendapati: ${formattedNotes}`,
    pihakTerlibat: pihakLines.join('\n'),
    tindakanAwal,
    statusSusulan,
    penutup:
      'Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.\n\ns.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan',
  };
}

// API endpoint to generate formal report using Gemini with multi-model fallback
app.post('/api/generate-report', async (req, res) => {
  const {
    jenisKes,
    tarikh,
    masa,
    lokasi,
    butiran,
    namaPembantu,
    pihakTerlibat,
    butiranKenderaan,
  } = req.body || {};

  if (!butiran && !jenisKes) {
    return res.status(400).json({ error: 'Butiran atau jenis kes diperlukan.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const fallbackData = buildSmartStructuredReport({
      jenisKes,
      tarikh,
      masa,
      lokasi,
      butiran,
      namaPembantu,
      pihakTerlibat,
      butiranKenderaan,
    });
    return res.json({
      success: true,
      data: fallbackData,
      usedFallback: true,
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const userPrompt = `Sila hasilkan Laporan Rasmi Eksekutif Polis Bantuan berdasarkan maklumat berikut:
Pegawai / Pembantu Keselamatan Bertugas: ${namaPembantu || 'Tidak dinyatakan'}
Jenis Kes: ${jenisKes || 'Tidak dinyatakan'}
Tarikh: ${tarikh || 'Tidak dinyatakan'}
Masa: ${masa || 'Tidak dinyatakan'}
Lokasi: ${lokasi || 'Tidak dinyatakan'}
Pihak Terlibat: ${pihakTerlibat || 'Rujuk butiran kes'}
Butiran Kenderaan: ${butiranKenderaan || 'Tiada'}
Kronologi / Nota Kasar Kes: ${butiran || 'Tiada'}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      tajuk: { type: Type.STRING, description: 'TAJUK: Laporan Awal [Jenis Kejadian]' },
      maklumatRingkas: { type: Type.STRING, description: 'MAKLUMAT RINGKAS: Tarikh, Masa, Lokasi (Maksimum 4 baris)' },
      latarBelakang: { type: Type.STRING, description: 'LATAR BELAKANG / BUTIRAN KEJADIAN: Huraian rasmi kejadian secara padat dan objektif' },
      pihakTerlibat: { type: Type.STRING, description: 'BUTIRAN PIHAK TERLIBAT: Nama, No. Matrik/KP, Fakulti, dan Kenderaan Terlibat (jika ada)' },
      tindakanAwal: { type: Type.STRING, description: 'TINDAKAN AWAL: Tindakan pantas yang diambil oleh pihak Polis Bantuan' },
      statusSusulan: { type: Type.STRING, description: 'STATUS / TINDAKAN SUSULAN: Hala tuju kes (HEP, Tatatertib Universiti, PDRM, Rekod Balai, dll)' },
      penutup: { type: Type.STRING, description: 'PENUTUP: Sekian laporan awal ini diangkat untuk makluman YBhg. Datuk / Tuan. (s.k. COO)' },
    },
    required: ['tajuk', 'maklumatRingkas', 'latarBelakang', 'pihakTerlibat', 'tindakanAwal', 'statusSusulan', 'penutup'],
  };

  // Try fast models with separate quota buckets first
  const candidateModels = [
    { name: 'gemini-3.1-flash-lite', useLowThinking: false },
    { name: 'gemini-flash-latest', useLowThinking: false },
    { name: 'gemini-3.8-flash', useLowThinking: true },
  ];

  for (const candidate of candidateModels) {
    try {
      const config: Record<string, unknown> = {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema,
      };
      if (candidate.useLowThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }

      const response: any = await Promise.race([
        ai.models.generateContent({
          model: candidate.name,
          contents: userPrompt,
          config,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout on ${candidate.name}`)), 18000)
        ),
      ]);

      const text = (response?.text || '').trim();
      if (text) {
        const parsedData = JSON.parse(text);
        return res.json({
          success: true,
          data: parsedData,
          modelUsed: candidate.name,
        });
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      console.log(`Model ${candidate.name} skipped (${msg.slice(0, 120)})`);
      // Continue to next model in fallback chain
    }
  }

  // If all Gemini models hit daily quota (429) or timeout, return structured report cleanly
  const fallbackData = buildSmartStructuredReport({
    jenisKes,
    tarikh,
    masa,
    lokasi,
    butiran,
    namaPembantu,
    pihakTerlibat,
    butiranKenderaan,
  });

  return res.json({
    success: true,
    data: fallbackData,
    usedFallback: true,
  });
});

// API endpoint for PWA Background Sync & Periodic Background Sync
app.post('/api/pwa/sync', (req, res) => {
  const { source } = req.body || {};
  return res.json({
    success: true,
    source: source || 'manual',
    syncedAt: new Date().toISOString(),
  });
});

// Universal DOCX download relay (supports all browsers, iOS Safari, PWA, and Android WebView APK wrappers)
app.post('/api/export-docx', (req, res) => {
  try {
    const { filename, base64 } = req.body || {};
    if (!base64 || typeof base64 !== 'string') {
      return res.status(400).json({ error: 'Kandungan fail DOCX tidak sah.' });
    }
    const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Saiz fail DOCX melebihi had yang dibenarkan.' });
    }

    cleanupExpiredDocxEntries();
    const safeFilename = sanitizeDocxFilename(filename);
    const token = crypto.randomBytes(16).toString('hex');
    docxDownloadStore.set(token, {
      buffer,
      filename: safeFilename,
      expiresAt: Date.now() + DOCX_TTL_MS,
    });

    return res.json({
      success: true,
      token,
      filename: safeFilename,
      downloadUrl: `/api/export-docx/${token}/${encodeURIComponent(safeFilename)}`,
    });
  } catch (err) {
    console.error('Gagal memproses fail DOCX:', err);
    return res.status(500).json({ error: 'Ralat pelayan semasa menyediakan fail DOCX.' });
  }
});

// Support both /api/export-docx/:token and /api/export-docx/:token/:filename (filename in path helps Android DownloadManager detect .docx)
app.head('/api/export-docx/:token/:filename?', (req, res) => {
  cleanupExpiredDocxEntries();
  const entry = docxDownloadStore.get(req.params.token);
  if (!entry) {
    return res.status(404).end();
  }
  res.setHeader('Content-Type', DOCX_MIME);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${entry.filename}"; filename*=UTF-8''${encodeURIComponent(entry.filename)}`
  );
  res.setHeader('Content-Length', entry.buffer.length.toString());
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).end();
});

app.get('/api/export-docx/:token/:filename?', (req, res) => {
  cleanupExpiredDocxEntries();
  const entry = docxDownloadStore.get(req.params.token);
  if (!entry) {
    return res.status(404).send('Pautan muat turun DOCX telah tamat tempoh. Sila jana semula daripada Print Preview.');
  }
  res.setHeader('Content-Type', DOCX_MIME);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${entry.filename}"; filename*=UTF-8''${encodeURIComponent(entry.filename)}`
  );
  res.setHeader('Content-Length', entry.buffer.length.toString());
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.send(entry.buffer);
});

app.post('/api/export-docx-direct', (req, res) => {
  try {
    const { filename, base64 } = req.body || {};
    if (!base64 || typeof base64 !== 'string') {
      return res.status(400).send('Kandungan fail DOCX tidak sah.');
    }
    const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      return res.status(400).send('Saiz fail DOCX melebihi had yang dibenarkan.');
    }
    const safeFilename = sanitizeDocxFilename(filename);
    res.setHeader('Content-Type', DOCX_MIME);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`
    );
    res.setHeader('Content-Length', buffer.length.toString());
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(buffer);
  } catch {
    return res.status(500).send('Ralat menyediakan muat turun DOCX.');
  }
});

// Ensure .well-known/web-app-origin-association is served with application/json
app.use('/.well-known/web-app-origin-association', (_req, res, next) => {
  res.type('application/json');
  next();
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const httpServer = http.createServer(app);
  const distIndexPath = path.resolve(__dirname, 'dist', 'index.html');
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distIndexPath));

  if (!isProduction) {
    const isHmrDisabled =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE) ||
      Boolean(process.env.APP_URL && process.env.APP_URL.includes('.run.app'));

    if (isHmrDisabled) {
      // Vite 8 injects /@vite/client which unconditionally opens a WebSocket even when hmr/ws are false.
      // Serve a compatible no-WebSocket ESM client shim for dev CSS/HMR imports so preview never fails on WS.
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
        ws: isHmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
