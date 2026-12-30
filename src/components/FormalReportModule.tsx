import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Sparkles,
  Eye,
  WifiOff,
  AlertTriangle,
  Loader2,
  Trash2,
  CheckCircle2,
  FileCheck2,
  X,
  Plus,
  Edit2,
} from 'lucide-react';
import { FormalReportData, FormalReportDraft, AppSettings } from '../types';
import { initialFormalReport, KES_OPTIONS } from '../sampleData';
import { ActionBar } from './ActionBar';
import { saveFormalReports, getSavedFormal } from '../services/storageService';

export { KES_OPTIONS };

interface FormalReportModuleProps {
  onBackToHome: () => void;
  settings: AppSettings;
}

function makeDraftId(): string {
  return `formal_draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyFormalDraft(): FormalReportDraft {
  return {
    draftId: makeDraftId(),
    updatedAt: new Date().toISOString(),
    namaPembantuKeselamatan: '',
    tarikh: '',
    masa: '',
    lokasi: '',
    jenisKes: KES_OPTIONS[0],
    butiranMentah: '',
    butiranKenderaan: '',
    tajuk: '',
    maklumatRingkas: '',
    latarBelakang: '',
    pihakTerlibat: '',
    tindakanAwal: '',
    statusSusulan: '',
    penutup: '',
    manualReportContent: '',
    namaPelapor: '',
    pangkat: '',
    noPersonel: '',
  };
}

function buildManualDisciplineSections(formData: FormalReportData) {
  const jenis = (formData.jenisKes || KES_OPTIONS[0]).trim();
  const tarikh = (formData.tarikh || new Date().toLocaleDateString('ms-MY')).trim();
  const masa = (formData.masa || 'Waktu Bertugas').trim();
  const lokasi = (formData.lokasi || 'Kawasan Bertugas').trim();
  const pegawai = (formData.namaPembantuKeselamatan || 'Anggota Polis Bantuan Bertugas').trim();
  const pihak = (formData.pihakTerlibat || 'Tiada / Rujuk kronologi kejadian').trim();
  const kenderaan = (formData.butiranKenderaan || 'Tiada').trim();
  const notaKasar = (formData.butiranMentah || 'Tiada nota tambahan dinyatakan.').trim();

  const lowerJenis = jenis.toLowerCase();
  const lowerNota = notaKasar.toLowerCase();

  let tindakanAwal = `Anggota Polis Bantuan bertugas (${pegawai}) telah menjalankan pemeriksaan lanjut di lokasi kejadian (${lokasi}), merekodkan keterangan awal pihak terlibat, serta memastikan keadaan keselamatan di lokasi berada dalam keadaan terkawal.`;
  let statusSusulan = `Kes telah direkodkan di dalam Buku Harian Balai (Station Diary) Polis Bantuan dan dimajukan kepada Pegawai Keselamatan Kanan serta pihak pengurusan berkaitan untuk tindakan lanjut.`;

  if (lowerJenis.includes('bahan terlarang') || lowerNota.includes('ketum') || lowerNota.includes('dadah')) {
    tindakanAwal = `Anggota Polis Bantuan bertugas (${pegawai}) telah menjalankan pemeriksaan keselamatan di ${lokasi}, merekodkan butiran lengkap pihak terlibat, serta merampas barang kes bagi tujuan rekod dan siasatan lanjut. Pihak terlibat memberikan kerjasama penuh tanpa sebarang insiden pergelutan.`;
    statusSusulan = `Barang kes disimpan di bilik keselamatan Balai Polis Bantuan. Laporan rasmi diserahkan kepada pihak pengurusan berkaitan dan Jawatankuasa Tatatertib untuk tindakan susulan.`;
  } else if (lowerJenis.includes('kecurian') || lowerNota.includes('hilang') || lowerNota.includes('curi')) {
    tindakanAwal = `Anggota Polis Bantuan bertugas (${pegawai}) telah membuat rondaan dan carian awal di sekitar ${lokasi}, menyemak liputan kamera litar tertutup (CCTV) berhampiran, serta membantu pengadu merekodkan repot kehilangan di Balai Polis Bantuan.`;
    statusSusulan = `Siasatan lanjut dan semakan rakaman CCTV sedang dijalankan oleh Unit Siasatan Polis Bantuan. Pengadu turut dinasihatkan membuat repot rasmi di Balai Polis PDRM berhampiran bagi tujuan tuntutan insurans.`;
  } else if (lowerJenis.includes('pencerobohan') || lowerNota.includes('ceroboh') || lowerNota.includes('orang luar')) {
    tindakanAwal = `Anggota Polis Bantuan bertugas (${pegawai}) telah menahan dan memeriksa identiti pihak terlibat di ${lokasi}, memberikan amaran keras berkaitan peraturan kawasan larangan, serta mengarahkan dan mengiringi pihak tersebut keluar dari premis.`;
    statusSusulan = `Kekerapan rondaan keselamatan di sekitar ${lokasi} telah dipertingkatkan dan butiran pihak terlibat telah direkodkan di Pos Kawalan Utama bagi mengelakkan kejadian berulang.`;
  }

  const tajuk = `Laporan Awal ${jenis}`;
  const maklumatRingkas = `Tarikh Kejadian : ${tarikh}\nMasa Kejadian   : ${masa}\nLokasi Kejadian : ${lokasi}\nKlasifikasi Kes : ${jenis}`;
  const latarBelakang = `Pada ${tarikh} jam lebih kurang ${masa}, anggota Polis Bantuan bertugas (${pegawai}) telah menerima maklumat / mengesan kejadian ${jenis} bertempat di ${lokasi}. Butiran kejadian adalah seperti berikut:\n${notaKasar}`;
  const pihakTerlibatText = `Pihak Terlibat    : ${pihak}\nButiran Kenderaan : ${kenderaan}`;
  const penutup = `Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.\n\ns.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan`;

  return {
    tajuk,
    maklumatRingkas,
    latarBelakang,
    pihakTerlibat: pihak,
    tindakanAwal,
    statusSusulan,
    penutup,
    pihakTerlibatBlock: pihakTerlibatText,
  };
}

function buildSingleBoxDocument(
  data: {
    namaPembantuKeselamatan: string;
    tarikh: string;
    masa: string;
    lokasi: string;
    jenisKes: string;
    tajuk: string;
    maklumatRingkas: string;
    latarBelakang: string;
    pihakTerlibat: string;
    butiranKenderaan: string;
    tindakanAwal: string;
    statusSusulan: string;
    penutup: string;
  },
  agencyFull: string,
  agencyShort: string
): string {
  const pegawai = (data.namaPembantuKeselamatan || 'Anggota Polis Bantuan Bertugas').trim();
  const tarikh = (data.tarikh || new Date().toLocaleDateString('ms-MY')).trim();
  const tajuk = (data.tajuk || `Laporan Awal ${data.jenisKes || 'Keselamatan'}`).trim();
  const maklumatRingkas = (
    data.maklumatRingkas ||
    `Tarikh Kejadian : ${tarikh}\nMasa Kejadian   : ${data.masa || '-'}\nLokasi Kejadian : ${data.lokasi || '-'}\nKlasifikasi Kes : ${data.jenisKes || '-'}`
  ).trim();
  const latarBelakang = (data.latarBelakang || '-').trim();
  const pihak = (data.pihakTerlibat || 'Tiada').trim();
  const kenderaan = (data.butiranKenderaan || 'Tiada').trim();
  const tindakanAwal = (data.tindakanAwal || '-').trim();
  const statusSusulan = (data.statusSusulan || '-').trim();
  const penutup = (
    data.penutup ||
    'Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.\n\ns.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan'
  ).trim();

  const pihakSection = pihak.includes('Butiran Kenderaan')
    ? pihak
    : `Pihak Terlibat    : ${pihak}\nButiran Kenderaan : ${kenderaan}`;

  const cleanFull = agencyFull.trim();
  const cleanShort = agencyShort.trim();
  const agencyHeaderLine = cleanFull
    ? `${cleanFull.toUpperCase()}${cleanShort ? ` (${cleanShort})` : ''}`
    : cleanShort
      ? `POLIS BANTUAN ${cleanShort.toUpperCase()}`
      : 'POLIS BANTUAN';
  const agencyFooterLine = cleanFull
    ? `Polis Bantuan ${cleanFull}${cleanShort ? ` (${cleanShort})` : ''}`
    : cleanShort
      ? `Polis Bantuan ${cleanShort}`
      : 'Polis Bantuan';

  return `PEJABAT KESELAMATAN
${agencyHeaderLine}
LAPORAN RASMI POLIS BANTUAN
============================================================
Pegawai / Pembantu Keselamatan Bertugas : ${pegawai}
Tarikh Laporan : ${tarikh}
============================================================

1. TAJUK:
${tajuk}

2. MAKLUMAT RINGKAS:
${maklumatRingkas}

3. LATAR BELAKANG / BUTIRAN KEJADIAN:
${latarBelakang}

4. BUTIRAN PIHAK TERLIBAT & KENDERAAN:
${pihakSection}

5. TINDAKAN AWAL:
${tindakanAwal}

6. STATUS / TINDAKAN SUSULAN:
${statusSusulan}

7. PENUTUP:
${penutup}

============================================================
"BERKHIDMAT UNTUK NEGARA"

Disediakan oleh:
(${pegawai})
${agencyFooterLine}`;
}

function hydrateFormalDraft(
  raw: Partial<FormalReportDraft>,
  agencyFull: string,
  agencyShort: string
): FormalReportDraft {
  const merged: FormalReportDraft = {
    ...initialFormalReport,
    ...raw,
    draftId: raw.draftId || makeDraftId(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    namaPembantuKeselamatan: raw.namaPembantuKeselamatan ?? '',
    tarikh: raw.tarikh ?? '',
    masa: raw.masa ?? '',
    lokasi: raw.lokasi ?? '',
    jenisKes: raw.jenisKes || KES_OPTIONS[0],
    butiranMentah: raw.butiranMentah ?? '',
    butiranKenderaan: raw.butiranKenderaan ?? '',
    pihakTerlibat: raw.pihakTerlibat ?? '',
    manualReportContent: raw.manualReportContent ?? '',
  };

  if (!merged.manualReportContent.trim() && (merged.butiranMentah.trim() || merged.latarBelakang.trim())) {
    const sections = buildManualDisciplineSections(merged);
    merged.manualReportContent = buildSingleBoxDocument(
      {
        ...merged,
        ...sections,
      },
      agencyFull,
      agencyShort
    );
  }
  return merged;
}

export const FormalReportModule: React.FC<FormalReportModuleProps> = ({
  onBackToHome,
  settings,
}) => {
  const agencyShort = (settings.agencyName || '').trim();
  const agencyFull = (settings.agencyFullName || '').trim();

  const [activeLayer, setActiveLayer] = useState<1 | 2>(1);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number>(() => getSavedFormal().length);
  const [showGenOptions, setShowGenOptions] = useState<boolean>(false);

  // Persistent list of active drafts (all retained until user deletes them)
  const [drafts, setDrafts] = useState<FormalReportDraft[]>(() => {
    try {
      const savedDrafts = localStorage.getItem('pb_utem_formal_drafts');
      if (savedDrafts) {
        const parsed = JSON.parse(savedDrafts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((d) => hydrateFormalDraft(d, agencyFull, agencyShort));
        }
      }
      const legacySaved = localStorage.getItem('pb_utem_formal_report');
      if (legacySaved) {
        const parsed = JSON.parse(legacySaved);
        return [hydrateFormalDraft(parsed, agencyFull, agencyShort)];
      }
    } catch {
      // fallback to sample
    }
    return [hydrateFormalDraft(initialFormalReport, agencyFull, agencyShort)];
  });

  const [activeDraftId, setActiveDraftId] = useState<string>(() => drafts[drafts.length - 1].draftId);

  const formData: FormalReportDraft =
    drafts.find((d) => d.draftId === activeDraftId) || drafts[drafts.length - 1];

  const updateActiveDraft = (updater: (prev: FormalReportDraft) => FormalReportDraft) => {
    setIsSaved(false);
    setDrafts((prev) =>
      prev.map((d) =>
        d.draftId === formData.draftId
          ? { ...updater(d), updatedAt: new Date().toISOString() }
          : d
      )
    );
  };

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setErrorMessage(null);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save drafts to localStorage whenever drafts update
  useEffect(() => {
    try {
      localStorage.setItem('pb_utem_formal_drafts', JSON.stringify(drafts));
      if (formData) {
        localStorage.setItem('pb_utem_formal_report', JSON.stringify(formData));
      }
    } catch {
      // ignore storage quota warnings
    }
  }, [drafts, formData]);

  // All non-empty drafts (these stay in Layer 2 until user explicitly deletes them)
  const nonEmptyDrafts = drafts.filter(
    (d) =>
      d.manualReportContent.trim() ||
      d.butiranMentah.trim() ||
      d.tajuk.trim() ||
      d.lokasi.trim()
  );
  const layer2Drafts = nonEmptyDrafts.length > 0 ? nonEmptyDrafts : [formData];

  const handleSaveToStorage = () => {
    const docsToSave = layer2Drafts.map((d) => {
      if (!d.manualReportContent.trim() && d.butiranMentah.trim()) {
        const sections = buildManualDisciplineSections(d);
        return {
          ...d,
          ...sections,
          manualReportContent: buildSingleBoxDocument({ ...d, ...sections }, agencyFull, agencyShort),
        };
      }
      return d;
    });

    const result = saveFormalReports(docsToSave);
    setIsSaved(true);
    setSavedCount(result.count);
    const msg = result.wasRotated
      ? `Semua ${result.savedThisBatch} dokumen Laporan Formal disimpan! Had 300 dicapai, rekod tertua dipadam (FIFO). (Jumlah: ${result.count}/300)`
      : `Semua ${result.savedThisBatch} dokumen Laporan Formal berjaya disimpan ke Simpan Laporan! (Jumlah: ${result.count}/300)`;
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 4000);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    updateActiveDraft((prev) => ({ ...prev, [name]: value }));
  };

  const handleDraftContentChange = (draftId: string, value: string) => {
    setIsSaved(false);
    setDrafts((prev) =>
      prev.map((d) =>
        d.draftId === draftId
          ? { ...d, manualReportContent: value, updatedAt: new Date().toISOString() }
          : d
      )
    );
  };

  const handleAddNewDraft = () => {
    const fresh = createEmptyFormalDraft();
    setDrafts((prev) => [...prev, fresh]);
    setActiveDraftId(fresh.draftId);
    setIsSaved(false);
    setErrorMessage(null);
    setActiveLayer(1);
    setSaveToast('Draf laporan baharu dibuka. Draf lama masih disimpan di senarai.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleDeleteSingleDraft = (draftId: string) => {
    setIsSaved(false);
    setDrafts((prev) => {
      const remaining = prev.filter((d) => d.draftId !== draftId);
      if (remaining.length === 0) {
        const fresh = createEmptyFormalDraft();
        setActiveDraftId(fresh.draftId);
        return [fresh];
      }
      if (activeDraftId === draftId) {
        setActiveDraftId(remaining[remaining.length - 1].draftId);
      }
      return remaining;
    });
    setSaveToast('Draf laporan yang dipilih telah dipadam.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  // Open Modal when clicking "Jana Laporan!"
  const handleOpenGenerateModal = () => {
    setErrorMessage(null);
    if (!formData.butiranMentah.trim()) {
      setErrorMessage('Sila masukkan Kronologi Mentah / Nota Kasar Kes terlebih dahulu sebelum menjana laporan.');
      return;
    }
    setShowGenOptions(true);
  };

  // PILIHAN 1: Jana Tanpa AI (< 8 saat, serta-merta & berdisiplin)
  const handleGenerateWithoutAI = () => {
    setShowGenOptions(false);
    setErrorMessage(null);

    const sections = buildManualDisciplineSections(formData);
    const fullBoxText = buildSingleBoxDocument(
      {
        ...formData,
        tajuk: sections.tajuk,
        maklumatRingkas: sections.maklumatRingkas,
        latarBelakang: sections.latarBelakang,
        pihakTerlibat: formData.pihakTerlibat || 'Rujuk butiran kejadian',
        butiranKenderaan: formData.butiranKenderaan || 'Tiada',
        tindakanAwal: sections.tindakanAwal,
        statusSusulan: sections.statusSusulan,
        penutup: sections.penutup,
      },
      agencyFull,
      agencyShort
    );

    updateActiveDraft((prev) => ({
      ...prev,
      tajuk: sections.tajuk,
      maklumatRingkas: sections.maklumatRingkas,
      latarBelakang: sections.latarBelakang,
      tindakanAwal: sections.tindakanAwal,
      statusSusulan: sections.statusSusulan,
      penutup: sections.penutup,
      manualReportContent: fullBoxText,
    }));

    setActiveLayer(2);
    setSaveToast('Laporan berjaya disusun secara manual & berdisiplin! Draf lama turut kekal dipaparkan.');
    setTimeout(() => setSaveToast(null), 4000);
  };

  // PILIHAN 2: Jana Dengan AI Gemini (10 hingga 39 saat)
  const handleGenerateWithAI = async () => {
    setShowGenOptions(false);
    setErrorMessage(null);

    if (!navigator.onLine) {
      handleGenerateWithoutAI();
      return;
    }

    setIsGenerating(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 39000);

    try {
      const response = await fetch('/api/generate-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jenisKes: formData.jenisKes,
          tarikh: formData.tarikh,
          masa: formData.masa,
          lokasi: formData.lokasi,
          namaPembantu: formData.namaPembantuKeselamatan,
          pihakTerlibat: formData.pihakTerlibat,
          butiranKenderaan: formData.butiranKenderaan,
          butiran: formData.butiranMentah,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const resData = await response.json();

      if (!response.ok || !resData?.success || !resData?.data) {
        throw new Error(resData?.error || 'Penjanaan AI gagal, beralih ke susunan disiplin.');
      }

      const generated = resData.data;
      const sections = buildManualDisciplineSections(formData);

      const mergedSections = {
        ...formData,
        tajuk: generated.tajuk || sections.tajuk,
        maklumatRingkas: generated.maklumatRingkas || sections.maklumatRingkas,
        latarBelakang: generated.latarBelakang || sections.latarBelakang,
        pihakTerlibat: generated.pihakTerlibat || formData.pihakTerlibat || 'Tiada',
        butiranKenderaan: formData.butiranKenderaan || 'Tiada',
        tindakanAwal: generated.tindakanAwal || sections.tindakanAwal,
        statusSusulan: generated.statusSusulan || sections.statusSusulan,
        penutup: generated.penutup || sections.penutup,
      };

      const fullBoxText = buildSingleBoxDocument(mergedSections, agencyFull, agencyShort);

      updateActiveDraft((prev) => ({
        ...prev,
        tajuk: mergedSections.tajuk,
        maklumatRingkas: mergedSections.maklumatRingkas,
        latarBelakang: mergedSections.latarBelakang,
        pihakTerlibat: mergedSections.pihakTerlibat,
        tindakanAwal: mergedSections.tindakanAwal,
        statusSusulan: mergedSections.statusSusulan,
        penutup: mergedSections.penutup,
        manualReportContent: fullBoxText,
      }));

      setActiveLayer(2);
      setSaveToast(
        resData.usedFallback
          ? 'Kuota harian AI penuh — Laporan telah disusun secara automatik mengikut format rasmi!'
          : 'Laporan AI Gemini berjaya dijana! Anda boleh menyunting keseluruhan laporan di dalam kotak di bawah.'
      );
      setTimeout(() => setSaveToast(null), 4500);
    } catch {
      clearTimeout(timeoutId);
      const sections = buildManualDisciplineSections(formData);
      const fullBoxText = buildSingleBoxDocument(
        {
          ...formData,
          tajuk: sections.tajuk,
          maklumatRingkas: sections.maklumatRingkas,
          latarBelakang: sections.latarBelakang,
          pihakTerlibat: formData.pihakTerlibat || 'Rujuk butiran kejadian',
          butiranKenderaan: formData.butiranKenderaan || 'Tiada',
          tindakanAwal: sections.tindakanAwal,
          statusSusulan: sections.statusSusulan,
          penutup: sections.penutup,
        },
        agencyFull,
        agencyShort
      );

      updateActiveDraft((prev) => ({
        ...prev,
        tajuk: sections.tajuk,
        maklumatRingkas: sections.maklumatRingkas,
        latarBelakang: sections.latarBelakang,
        tindakanAwal: sections.tindakanAwal,
        statusSusulan: sections.statusSusulan,
        penutup: sections.penutup,
        manualReportContent: fullBoxText,
      }));

      setActiveLayer(2);
      setSaveToast('Sambungan AI perlahan — Laporan telah disusun secara automatik ke dalam kotak output.');
      setTimeout(() => setSaveToast(null), 4500);
    } finally {
      setIsGenerating(false);
    }
  };

  // Muat Contoh Pantas (Kes 1, Kes 2, Kes 3)
  const handleSetSample = (kes: string) => {
    setErrorMessage(null);
    let updated: FormalReportDraft;

    if (kes === 'Kes 1: Bahan Terlarang (Ketum)') {
      updated = {
        ...formData,
        namaPembantuKeselamatan: formData.namaPembantuKeselamatan || 'Kpl/PB 1042 Mohd Azlan bin Kassim',
        jenisKes: KES_OPTIONS[0],
        tarikh: '04/06/2026',
        masa: '14:00',
        lokasi: 'Kolej Kediaman Tun Dr Ismail',
        pihakTerlibat: 'Ahmad bin Badri (No. Matrik: A220111, Fakulti Sains)',
        butiranKenderaan: 'Tiada',
        butiranMentah:
          'Pelajar Ahmad bin Badri (No Matrik: A220111, Fakulti Sains) dikesan memiliki sebotol cecair disyaki ketum di dalam biliknya semasa pemeriksaan keselamatan rutin. Pelajar beri kerjasama, tiada pergelutan. Bahan dirampas untuk rekod.',
      };
    } else if (kes === 'Kes 2: Kecurian Motosikal Pelajar') {
      updated = {
        ...formData,
        namaPembantuKeselamatan: formData.namaPembantuKeselamatan || 'Kpl/PB 1042 Mohd Azlan bin Kassim',
        jenisKes: KES_OPTIONS[1],
        tarikh: '04/11/2026',
        masa: '09:30',
        lokasi: 'Tempat Letak Kenderaan Kolej Kediaman Satria',
        pihakTerlibat: 'Muhammad Hafiz bin Abdullah (No. Matrik: B01241012, FKE)',
        butiranKenderaan: 'Motosikal Yamaha Y15ZR (Warna Biru), No. Pendaftaran: MBE 7821',
        butiranMentah:
          'Motosikal pelajar jenis Yamaha Y15ZR milik Muhammad Hafiz bin Abdullah (B01241012) disedari hilang di parkir Kolej Kediaman Satria pada jam 09:30 pagi. Kali terakhir dilihat pada malam sebelumnya jam 22:00 dalam keadaan berkunci handle dan cakera brek. Semakan CCTV sedang dilakukan. Anggaran kerugian RM 8,500.',
      };
    } else {
      updated = {
        ...formData,
        namaPembantuKeselamatan: formData.namaPembantuKeselamatan || 'Kpl/PB 1042 Mohd Azlan bin Kassim',
        jenisKes: KES_OPTIONS[2],
        tarikh: '12/08/2026',
        masa: '23:15',
        lokasi: 'Pagar Perimeter Kolej Kediaman Lestari',
        pihakTerlibat: '2 Orang Awam Luar (Tiada Pas Pelawat / Kad Matrik)',
        butiranKenderaan: 'Kereta Proton Wira Kelabu, No. Pendaftaran: Wab 4512',
        butiranMentah:
          'Dua lelaki orang awam luar dikesan berada di dalam kawasan Kolej Kediaman Lestari tanpa pas pelawat sah semasa rondaan malam Polis Bantuan. Pemeriksaan mendapati tiada unsur jenayah kekerasan, namun mereka telah diberi amaran keras, direkodkan butiran KP, dan diiring keluar dari kawasan kampus serta-merta.',
      };
    }

    const sections = buildManualDisciplineSections(updated);
    updated.tajuk = sections.tajuk;
    updated.maklumatRingkas = sections.maklumatRingkas;
    updated.latarBelakang = sections.latarBelakang;
    updated.tindakanAwal = sections.tindakanAwal;
    updated.statusSusulan = sections.statusSusulan;
    updated.penutup = sections.penutup;
    updated.manualReportContent = buildSingleBoxDocument(
      {
        ...updated,
        ...sections,
      },
      agencyFull,
      agencyShort
    );

    updateActiveDraft(() => updated);
  };

  // Padam semua draf & kosongkan kotak nota di Layer 2 (Tanpa window.confirm)
  const handleClearAll = () => {
    const emptyState = createEmptyFormalDraft();
    setDrafts([emptyState]);
    setActiveDraftId(emptyState.draftId);
    setIsSaved(false);
    setErrorMessage(null);
    localStorage.removeItem('pb_utem_formal_report');
    localStorage.removeItem('pb_utem_formal_drafts');
    setSaveToast('Semua kandungan dan draf laporan telah dipadam sepenuhnya.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  // Switch to Layer 2 and ensure active draft has output content if input fields were filled
  const handleSwitchToLayer2 = () => {
    if (!formData.manualReportContent.trim() && formData.butiranMentah.trim()) {
      const sections = buildManualDisciplineSections(formData);
      const fullBoxText = buildSingleBoxDocument(
        {
          ...formData,
          ...sections,
        },
        agencyFull,
        agencyShort
      );
      updateActiveDraft((prev) => ({
        ...prev,
        tajuk: sections.tajuk,
        maklumatRingkas: sections.maklumatRingkas,
        latarBelakang: sections.latarBelakang,
        tindakanAwal: sections.tindakanAwal,
        statusSusulan: sections.statusSusulan,
        penutup: sections.penutup,
        manualReportContent: fullBoxText,
      }));
    }
    setActiveLayer(2);
  };

  // WhatsApp & Email share text across all active Layer 2 documents
  const shareTitle =
    layer2Drafts.length > 1
      ? `${layer2Drafts.length} Laporan Formal Polis Bantuan ${agencyShort}`
      : formData.tajuk || `Laporan Formal Polis Bantuan ${agencyShort}`;
  const shareText = layer2Drafts
    .map((d, idx) => {
      const text =
        d.manualReportContent.trim() ||
        buildSingleBoxDocument({ ...d, ...buildManualDisciplineSections(d) }, agencyFull, agencyShort);
      return layer2Drafts.length > 1 ? `--- DOKUMEN ${idx + 1} / ${layer2Drafts.length} ---\n${text}` : text;
    })
    .join('\n\n============================================================\n\n');

  const emailSubject =
    layer2Drafts.length > 1
      ? `${layer2Drafts.length} Laporan Formal Keselamatan - Polis Bantuan ${agencyShort}`
      : `${formData.tajuk || 'Laporan Awal Keselamatan'} - Polis Bantuan ${agencyShort}`;
  const emailBody = shareText;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <div
        className="flex-1 overflow-hidden"
        onTouchStart={(e) => {
          (window as any).touchStartX = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const touchEndX = e.changedTouches[0].clientX;
          const deltaX = touchEndX - (window as any).touchStartX;
          if (deltaX > 60 && activeLayer === 2) {
            setActiveLayer(1);
          } else if (deltaX < -60 && activeLayer === 1) {
            handleSwitchToLayer2();
          }
        }}
      >
        {/* Top Bar Navigation */}
        <header className="no-print bg-[#001B3A] text-white border-b-2 border-[#FFD700] px-4 py-3 sticky top-0 z-30 shadow-md">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={onBackToHome}
                type="button"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-[15px] font-bold cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5 text-[#FFD700]" />
                <span className="hidden sm:inline">Menu Utama</span>
              </button>
              <div>
                <h1 className="text-[17px] sm:text-[19px] font-black tracking-wide">
                  Laporan Formal
                </h1>
              </div>
            </div>

            {/* Layer Switcher Tabs */}
            <div className="flex items-center p-1 bg-black/40 rounded-lg border border-white/20 text-[14px]">
              <button
                onClick={() => setActiveLayer(1)}
                type="button"
                className={`px-3.5 py-2 rounded font-bold transition-all cursor-pointer ${
                  activeLayer === 1
                    ? 'bg-[#FFD700] text-[#001B3A] shadow-xs'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                Input
              </button>
              <button
                onClick={handleSwitchToLayer2}
                type="button"
                className={`px-3.5 py-2 rounded font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeLayer === 2
                    ? 'bg-[#FFD700] text-[#001B3A] shadow-xs'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>Output ({layer2Drafts.length})</span>
              </button>
            </div>
          </div>
        </header>

        {/* Offline Alert */}
        {!isOnline && (
          <div className="no-print bg-amber-500 text-black px-4 py-3 flex items-center justify-center gap-2 font-bold text-[15px] shadow-sm border-b border-amber-600">
            <WifiOff className="w-5 h-5 text-[#001B3A] shrink-0" />
            <span>
              Mod Luar Talian: Anda masih boleh menjana laporan dengan segera menggunakan &quot;Jana Tanpa AI&quot;.
            </span>
          </div>
        )}

        {/* Modal Pilihan Penjanaan: Jana Tanpa AI vs Jana Dengan AI */}
        {showGenOptions && (
          <div className="no-print fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl border-2 border-[#001B3A] shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-[#001B3A] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#FFD700]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#FFD700]" />
                  <h3 className="text-[17px] font-black tracking-wide">
                    PILIH KAEDAH JANA LAPORAN
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGenOptions(false)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3.5">
                <p className="text-[14px] text-gray-600 leading-relaxed">
                  Sila pilih kaedah penyusunan laporan rasmi untuk dipaparkan di dalam kotak{' '}
                  <strong className="text-[#001B3A]">Output</strong>:
                </p>

                <button
                  type="button"
                  onClick={handleGenerateWithoutAI}
                  className="w-full p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-left shadow-md transition-all flex items-start gap-3.5 cursor-pointer"
                >
                  <div className="p-2.5 rounded-lg bg-white/20 shrink-0 mt-0.5">
                    <FileCheck2 className="w-6 h-6 text-[#FFD700]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-[16px]">Jana Tanpa AI</span>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded bg-[#FFD700] text-[#001B3A]">
                        &lt; 8 Saat (Pantas)
                      </span>
                    </div>
                    <p className="text-[13px] text-emerald-50 mt-1 leading-snug">
                      Susun secara manual dan berdisiplin semua input yang diterima ke dalam format rasmi serta-merta tanpa menunggu pelayan AI.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleGenerateWithAI}
                  className="w-full p-4 rounded-xl bg-[#001B3A] hover:bg-[#002855] active:bg-[#001226] text-white text-left shadow-md transition-all flex items-start gap-3.5 cursor-pointer"
                >
                  <div className="p-2.5 rounded-lg bg-white/15 shrink-0 mt-0.5">
                    <Sparkles className="w-6 h-6 text-[#FFD700]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-[16px]">Jana Dengan AI</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/15 text-gray-200">
                        10 - 39 Saat
                      </span>
                    </div>
                    <p className="text-[13px] text-gray-300 mt-1 leading-snug">
                      Gunakan AI Gemini untuk mengolah ayat kronologi kepada bahasa eksekutif keselamatan universiti.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGenOptions(false)}
                  className="w-full py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-[14px] transition-colors cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Container */}
        <main className="flex-1 p-3 sm:p-5 max-w-4xl mx-auto w-full">
          {/* =========================================================
              LAYER 1: INPUT BORANG DIGITAL
             ========================================================= */}
          {activeLayer === 1 && (
            <div className="space-y-5 animate-fadeIn">
              {/* 1. TAJUK UTAMA & KOTAK PINTASAN CONTOH */}
              <div className="bg-white p-4.5 rounded-xl border border-gray-200 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-black text-[#001B3A]">
                      LANGKAH 1: MASUKKAN BUTIRAN KEJADIAN
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddNewDraft}
                    className="flex items-center gap-1.5 text-[13px] px-3 py-2 rounded-lg bg-[#001B3A] hover:bg-[#002652] text-white font-bold border border-[#FFD700] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#FFD700]" />
                    <span>+ Draf Laporan Baru</span>
                  </button>
                </div>

                <div className="space-y-2 pt-1 border-t border-gray-100">
                  <p className="text-[13px] font-bold text-gray-700">
                    Muat Contoh Pantas (Klik untuk uji):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Kes 1: Bahan Terlarang (Ketum)',
                      'Kes 2: Kecurian Motosikal Pelajar',
                      'Kes 3: Pencerobohan Asrama (Orang Luar)',
                    ].map((kes) => (
                      <button
                        key={kes}
                        type="button"
                        onClick={() => handleSetSample(kes)}
                        className="text-[12px] px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#001B3A] font-bold border border-blue-200 transition-colors cursor-pointer"
                      >
                        {kes}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Senarai Draf Semasa (Kekal selagi tidak dipadam) */}
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-black text-[#001B3A] uppercase tracking-wider">
                    Senarai Draf Laporan Semasa ({drafts.length} dokumen)
                  </h3>
                  <span className="text-[11px] text-gray-500">Klik Edit untuk ubah draf</span>
                </div>
                <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1">
                  {[...drafts].reverse().map((d, revIdx) => {
                    const num = drafts.length - revIdx;
                    const isSelected = d.draftId === formData.draftId;
                    return (
                      <div
                        key={d.draftId}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-[#001B3A] bg-blue-50/70 ring-1 ring-[#001B3A]'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-[#001B3A] text-[#FFD700] text-xs font-black flex items-center justify-center shrink-0">
                            {num}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-black truncate">
                              {d.tajuk || d.jenisKes || `Draf Laporan #${num}`}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {d.tarikh || 'Tiada tarikh'} · {d.lokasi || 'Tiada lokasi'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveDraftId(d.draftId)}
                            className="px-2 py-1 text-[11px] font-bold rounded bg-blue-100 text-[#001B3A] hover:bg-blue-200 flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{isSelected ? 'Aktif' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleDraft(d.draftId)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            title="Padam draf ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {errorMessage && (
                <div className="bg-amber-50 border-2 border-amber-400 text-amber-950 p-4 rounded-xl flex items-start gap-3 text-base shadow-xs animate-fadeIn">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold text-amber-950 text-sm">{errorMessage}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="text-xs text-amber-800 hover:text-black font-bold underline cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {saveToast && (
                <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-md animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FFD700]" />
                    <span>{saveToast}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSaveToast(null)}
                    className="text-white hover:text-gray-200 text-xs underline font-normal ml-2 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {/* 2 & 3. STRUKTUR MEDAN BORANG UTAMA */}
              <div className="bg-white p-5 sm:p-6 rounded-xl border-2 border-[#001B3A] shadow-sm space-y-4">
                <div>
                  <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                    Nama Pembantu Keselamatan Bertugas <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="namaPembantuKeselamatan"
                    value={formData.namaPembantuKeselamatan || ''}
                    onChange={handleChange}
                    placeholder="Contoh: Kpl/PB1234 Ali bin Abu"
                    className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                    Jenis Kes / Klasifikasi Insiden <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="jenisKes"
                    value={formData.jenisKes || KES_OPTIONS[0]}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] bg-white font-medium"
                  >
                    {KES_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                      Tarikh Kejadian (Format: DD/MM/YYYY) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="tarikh"
                      value={formData.tarikh || ''}
                      onChange={handleChange}
                      placeholder="Contoh: 04/06/2026"
                      className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                      Masa Kejadian (Format 24 Jam / HH:MM) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="masa"
                      value={formData.masa || ''}
                      onChange={handleChange}
                      placeholder="Contoh: 14:00"
                      className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                    Lokasi Kejadian <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="lokasi"
                    value={formData.lokasi || ''}
                    onChange={handleChange}
                    placeholder="Contoh: Tempat Letak Kenderaan FTMK"
                    className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                      Pihak Terlibat (Nama / No. Matrik / KP)
                    </label>
                    <input
                      type="text"
                      name="pihakTerlibat"
                      value={formData.pihakTerlibat || ''}
                      onChange={handleChange}
                      placeholder="Contoh: Ahmad bin Badri (A220111)"
                      className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[15px] font-bold text-gray-800 mb-1.5">
                      Butiran Kenderaan (Jika Ada - Jenama, No. Plat)
                    </label>
                    <input
                      type="text"
                      name="butiranKenderaan"
                      value={formData.butiranKenderaan || ''}
                      onChange={handleChange}
                      placeholder="Contoh: Yamaha Y15ZR, MBE 7821"
                      className="w-full px-3.5 py-2.5 text-[16px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[15px] font-black text-[#001B3A]">
                    Kronologi Mentah / Nota Kasar Kes <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={5}
                    name="butiranMentah"
                    value={formData.butiranMentah || ''}
                    onChange={handleChange}
                    placeholder="Huraian terperinci kronologi kes, rakaman CCTV, tindakan susulan, dll..."
                    className="w-full p-3.5 text-[16px] border-2 border-gray-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-sans leading-relaxed"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleOpenGenerateModal}
                  disabled={isGenerating}
                  className="w-full py-4 px-6 rounded-xl bg-[#001B3A] hover:bg-[#002652] text-white font-black text-[18px] shadow-lg flex items-center justify-center gap-3 disabled:opacity-60 transition-all cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin text-[#FFD700]" />
                      <span>Menjana Laporan AI Gemini (10 - 39s)...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-6 h-6 text-[#FFD700]" />
                      <span>Jana Laporan!</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleClearAll}
                className="w-full flex items-center justify-center gap-1.5 text-[14px] px-3 py-2.5 rounded-lg bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 font-bold transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-red-700" />
                <span>Padam Semua Draf & Data</span>
              </button>
            </div>
          )}

          {/* =========================================================
              LAYER 2: OUTPUT LAPORAN FORMAL (SEMUA DRAF DIPAPAR & DISIMPAN)
             ========================================================= */}
          {activeLayer === 2 && (
            <div className="space-y-4 animate-fadeIn">
              <ActionBar
                onBackToEdit={() => setActiveLayer(1)}
                onSave={handleSaveToStorage}
                isSaved={isSaved}
                saveCountText={`${savedCount}/300`}
                orientation="portrait"
                shareTitle={shareTitle}
                shareText={shareText}
                emailSubject={emailSubject}
                emailBody={emailBody}
              />

              {saveToast && (
                <div className="no-print p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-lg animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FFD700]" />
                    <span>{saveToast}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSaveToast(null)}
                    className="text-white hover:text-gray-200 text-xs underline font-normal ml-2 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {/* Tambah Draf Baru bar */}
              <div className="no-print flex flex-wrap items-center justify-end gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-2xs text-xs">
                <button
                  type="button"
                  onClick={handleAddNewDraft}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#001B3A] text-white font-bold hover:bg-[#002652] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#FFD700]" />
                  <span>+ Tambah Laporan Baru</span>
                </button>
              </div>

              {/* All Active Drafts Container */}
              <div className="print-scroll-container max-h-[1600px] overflow-y-auto pr-1 space-y-6 pb-4">
                {[...layer2Drafts].reverse().map((draft, revIdx) => {
                  const docNum = layer2Drafts.length - revIdx;
                  return (
                    <div
                      key={draft.draftId}
                      className="space-y-2"
                      style={{
                        pageBreakAfter: revIdx < layer2Drafts.length - 1 ? 'always' : 'auto',
                        breakAfter: revIdx < layer2Drafts.length - 1 ? 'page' : 'auto',
                      }}
                    >
                      <div className="no-print flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-[#001B3A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                          <span>Dokumen {docNum} drpd {layer2Drafts.length}</span>
                          {revIdx === 0 && (
                            <span className="text-[10px] bg-amber-200 text-[#001B3A] px-1.5 py-0.5 rounded font-black uppercase">
                              Terbaharu
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDraftId(draft.draftId);
                              setActiveLayer(1);
                            }}
                            className="text-xs px-2.5 py-1 rounded bg-blue-100 text-[#001B3A] font-bold hover:bg-blue-200 cursor-pointer"
                          >
                            Edit Borang
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleDraft(draft.draftId)}
                            className="flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-red-100 text-red-800 hover:bg-red-200 font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Padam Draf Ini</span>
                          </button>
                        </div>
                      </div>

                      <div className="print-area bg-white p-4 sm:p-6 rounded-xl border border-gray-300 shadow-xs">
                        <textarea
                          value={draft.manualReportContent || ''}
                          onChange={(e) => handleDraftContentChange(draft.draftId, e.target.value)}
                          placeholder="Tiada kandungan laporan. Sila masukkan butiran di Input dan tekan 'Jana Laporan!', atau taip terus laporan anda di dalam kotak ini..."
                          style={{ fontFamily: 'Arial, sans-serif' }}
                          className="print:hidden w-full text-[14.5px] sm:text-[15px] leading-relaxed text-black bg-white border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] rounded-lg p-4 min-h-[620px] resize-y"
                        />
                        <div
                          style={{ fontFamily: 'Arial, sans-serif' }}
                          className="hidden print:block whitespace-pre-wrap text-[14.5px] leading-relaxed text-black"
                        >
                          {draft.manualReportContent || ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Butang Hapus Semua di Bawah Kotak Output */}
              <div className="no-print flex justify-end pb-4">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex items-center gap-1.5 text-[14px] px-4 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 active:bg-red-800 font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Padam Semua Draf</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
