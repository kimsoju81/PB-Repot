import React, { useState, useEffect } from 'react';
import { ArrowLeft, Sparkles, RotateCcw, Eye, Trash2, CheckCircle2, Plus, Edit2 } from 'lucide-react';
import { PoliceReportDraft, AppSettings } from '../types';
import { initialPoliceReport } from '../sampleData';
import { ActionBar } from './ActionBar';
import { ShieldLogo } from './ShieldLogo';
import { savePoliceReports, getSavedPolice } from '../services/storageService';

interface PoliceReportModuleProps {
  onBackToHome: () => void;
  settings: AppSettings;
}

function makePoliceDraftId(): string {
  return `police_draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyPoliceDraft(agencyShort = ''): PoliceReportDraft {
  return {
    draftId: makePoliceDraftId(),
    updatedAt: new Date().toISOString(),
    balai: agencyShort ? `Balai Polis Bantuan ${agencyShort}` : 'Balai Polis Bantuan',
    daerah: 'Melaka Tengah',
    kontinjen: 'Melaka',
    noRepot: '',
    tarikh: new Date().toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
    waktu: new Date().toLocaleTimeString('ms-MY', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    bahasaDiterima: 'Bahasa Melayu',

    penerimaNama: '',
    penerimaNoPersonel: '',
    penerimaPangkat: '',

    jurubahasaNama: '---',
    jurubahasaNoKp: '---',
    jurubahasaNoPolisTentera: '---',
    jurubahasaNoPaspot: '---',
    jurubahasaBahasaAsal: '---',
    jurubahasaAlamat: '---',

    pengaduNama: '',
    pengaduNoKp: '',
    pengaduNoPolisTentera: '---',
    pengaduNoPaspot: '---',
    pengaduNoSijilBeranak: '---',
    pengaduJantina: 'LELAKI',
    pengaduTarikhLahir: '',
    pengaduUmur: '',
    pengaduKeturunan: 'MELAYU',
    pengaduWarganegara: 'WARGANEGARA MALAYSIA',
    pengaduPekerjaan: '',
    pengaduAlamatTinggal: '',
    pengaduAlamatIbuBapa: '',
    pengaduAlamatPejabat: '---',
    pengaduNoTelRumah: '---',
    pengaduNoTelBimbit: '',
    pengaduEmel: '',

    keterangan: '',
  };
}

function hydratePoliceDraft(raw: Partial<PoliceReportDraft>): PoliceReportDraft {
  return {
    ...initialPoliceReport,
    ...raw,
    draftId: raw.draftId || makePoliceDraftId(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export const PoliceReportModule: React.FC<PoliceReportModuleProps> = ({
  onBackToHome,
  settings,
}) => {
  const agencyShort = (settings.agencyName || '').trim();
  const [activeLayer, setActiveLayer] = useState<1 | 2>(1);
  const [isSaved, setIsSaved] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number>(() => getSavedPolice().length);

  // Persistent list of active Police Report drafts (retained until explicitly deleted)
  const [drafts, setDrafts] = useState<PoliceReportDraft[]>(() => {
    try {
      const savedDrafts = localStorage.getItem('pb_utem_police_drafts');
      if (savedDrafts) {
        const parsed = JSON.parse(savedDrafts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((d) => hydratePoliceDraft(d));
        }
      }
      const legacySaved = localStorage.getItem('pb_utem_police_report');
      if (legacySaved) {
        return [hydratePoliceDraft(JSON.parse(legacySaved))];
      }
    } catch {
      // fallback
    }
    return [hydratePoliceDraft(initialPoliceReport)];
  });

  const [activeDraftId, setActiveDraftId] = useState<string>(() => drafts[drafts.length - 1].draftId);

  const report: PoliceReportDraft =
    drafts.find((d) => d.draftId === activeDraftId) || drafts[drafts.length - 1];

  // Save drafts to localStorage whenever drafts change
  useEffect(() => {
    try {
      localStorage.setItem('pb_utem_police_drafts', JSON.stringify(drafts));
      if (report) {
        localStorage.setItem('pb_utem_police_report', JSON.stringify(report));
      }
    } catch (err) {
      console.warn('Gagal menyimpan ke localStorage:', err);
    }
  }, [drafts, report]);

  const updateActiveDraft = (updater: (prev: PoliceReportDraft) => PoliceReportDraft) => {
    setIsSaved(false);
    setDrafts((prev) =>
      prev.map((d) =>
        d.draftId === report.draftId
          ? { ...updater(d), updatedAt: new Date().toISOString() }
          : d
      )
    );
  };

  const nonEmptyDrafts = drafts.filter(
    (d) => d.noRepot.trim() || d.pengaduNama.trim() || d.keterangan.trim()
  );
  const layer2Drafts = nonEmptyDrafts.length > 0 ? nonEmptyDrafts : [report];

  const handleSaveToStorage = () => {
    const result = savePoliceReports(layer2Drafts);
    setIsSaved(true);
    setSavedCount(result.count);
    const msg = result.wasRotated
      ? `Semua ${result.savedThisBatch} Repot Polis disimpan! Had 300 dicapai, rekod tertua dipadam (FIFO). (Jumlah: ${result.count}/300)`
      : `Semua ${result.savedThisBatch} Repot Polis berjaya disimpan ke Simpan Repot! (Jumlah: ${result.count}/300)`;
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 4000);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    updateActiveDraft((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddNewDraft = () => {
    const fresh = createEmptyPoliceDraft(agencyShort);
    setDrafts((prev) => [...prev, fresh]);
    setActiveDraftId(fresh.draftId);
    setIsSaved(false);
    setActiveLayer(1);
    setSaveToast('Draf repot baharu dibuka. Draf lama masih disimpan di senarai.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleDeleteSingleDraft = (draftId: string) => {
    setIsSaved(false);
    setDrafts((prev) => {
      const remaining = prev.filter((d) => d.draftId !== draftId);
      if (remaining.length === 0) {
        const fresh = createEmptyPoliceDraft(agencyShort);
        setActiveDraftId(fresh.draftId);
        return [fresh];
      }
      if (activeDraftId === draftId) {
        setActiveDraftId(remaining[remaining.length - 1].draftId);
      }
      return remaining;
    });
    setSaveToast('Draf repot yang dipilih telah dipadam.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleResetToSample = () => {
    updateActiveDraft((prev) => ({
      ...initialPoliceReport,
      draftId: prev.draftId,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleClear = () => {
    const emptyReport = createEmptyPoliceDraft(agencyShort);
    setDrafts([emptyReport]);
    setActiveDraftId(emptyReport.draftId);
    setIsSaved(false);
    localStorage.removeItem('pb_utem_police_report');
    localStorage.removeItem('pb_utem_police_drafts');
    setSaveToast('Semua draf repot telah dikosongkan.');
    setTimeout(() => setSaveToast(null), 3000);
  };

  // WhatsApp & Email formatted text across all active Output reports
  const pbLabel = agencyShort ? `Polis Bantuan ${agencyShort}` : 'Polis Bantuan';
  const shareTitle =
    layer2Drafts.length > 1
      ? `${layer2Drafts.length} Repot ${pbLabel}`
      : `Repot Polis Bantuan: ${report.noRepot || (agencyShort ? `PB/${agencyShort}` : 'PB')}`;
  const shareText = layer2Drafts
    .map(
      (r, idx) =>
        `${layer2Drafts.length > 1 ? `*--- REPOT ${idx + 1} / ${layer2Drafts.length} ---*\n` : ''}*POLIS DIRAJA MALAYSIA*\n*REPOT ${pbLabel.toUpperCase()}*\n----------------------------------\n*Balai:* ${r.balai}\n*Daerah:* ${r.daerah} | *Kontinjen:* ${r.kontinjen}\n*No Repot:* ${r.noRepot || '-'}\n*Tarikh / Waktu:* ${r.tarikh} (${r.waktu})\n*Bahasa Diterima:* ${r.bahasaDiterima}\n\n*BUTIR-BUTIR PENERIMA REPOT:*\nNama: ${r.penerimaNama || '-'}\nNo Personel: ${r.penerimaNoPersonel || '-'}\nPangkat: ${r.penerimaPangkat || '-'}\n\n*BUTIR-BUTIR PENGADU:*\nNama: ${r.pengaduNama || '-'}\nNo. K/P (Baru): ${r.pengaduNoKp || '-'}\nJantina: ${r.pengaduJantina || '-'} | Umur: ${r.pengaduUmur || '-'}\nPekerjaan: ${r.pengaduPekerjaan || '-'}\nAlamat Tinggal: ${r.pengaduAlamatTinggal || '-'}\nNo Tel(Bimbit): ${r.pengaduNoTelBimbit || '-'}\nEmel: ${r.pengaduEmel || '-'}\n\n*PENGADU MENYATAKAN :-*\n${r.keterangan || '-'}\n----------------------------------\n_Nota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan._`
    )
    .join('\n\n==================================\n\n');

  const emailSubject =
    layer2Drafts.length > 1
      ? `${layer2Drafts.length} REPOT ${pbLabel.toUpperCase()}`
      : `REPOT ${pbLabel.toUpperCase()}: ${report.noRepot || (agencyShort ? `PB/${agencyShort}` : 'PB')} - ${report.pengaduNama}`;
  const emailBody = layer2Drafts
    .map(
      (r, idx) =>
        `${layer2Drafts.length > 1 ? `--- REPOT ${idx + 1} / ${layer2Drafts.length} ---\n` : ''}POLIS DIRAJA MALAYSIA\nREPOT POLIS BANTUAN\n\nBalai: ${r.balai}\nDaerah: ${r.daerah}\nKontinjen: ${r.kontinjen}\nNo Repot: ${r.noRepot}\nTarikh: ${r.tarikh}\nWaktu: ${r.waktu}\nBahasa Diterima: ${r.bahasaDiterima}\n\nButir-butir Penerima Repot:\nNama: ${r.penerimaNama} | No Personel: ${r.penerimaNoPersonel} | Pangkat: ${r.penerimaPangkat}\n\nButir-butir Pengadu:\nNama: ${r.pengaduNama}\nNo K/P: ${r.pengaduNoKp}\nJantina: ${r.pengaduJantina} | Umur: ${r.pengaduUmur}\nAlamat Tinggal: ${r.pengaduAlamatTinggal}\nNo Tel: ${r.pengaduNoTelBimbit}\nEmel: ${r.pengaduEmel}\n\nPengadu Menyatakan :-\n${r.keterangan}\n\nNota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan.`
    )
    .join('\n\n==================================================\n\n');

  return (
    <div
      className="min-h-screen bg-gray-50 flex flex-col font-sans overflow-hidden"
      onTouchStart={(e) => {
        (window as any).touchStartX = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const touchEndX = e.changedTouches[0].clientX;
        const deltaX = touchEndX - (window as any).touchStartX;
        if (deltaX > 50) { // Swipe Right
          if (activeLayer === 2) setActiveLayer(1);
        } else if (deltaX < -50) { // Swipe Left
          if (activeLayer === 1) setActiveLayer(2);
        }
      }}
    >
      {/* Top App Bar (UI Only) */}
      <header className="no-print bg-[#001B3A] text-white border-b-2 border-[#FFD700] px-4 py-3 sticky top-0 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToHome}
              type="button"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-[15px] font-bold"
            >
              <ArrowLeft className="w-5 h-5 text-[#FFD700]" />
              <span className="hidden sm:inline">Menu Utama</span>
            </button>
            <div>
              <h1 className="text-[17px] sm:text-[19px] font-black tracking-wide">
                Repot Polis Bantuan
              </h1>
            </div>
          </div>

          {/* Layer Switcher Tabs */}
          <div className="flex items-center p-1 bg-black/40 rounded-lg border border-white/20 text-[14px]">
            <button
              onClick={() => setActiveLayer(1)}
              type="button"
              className={`px-3.5 py-2 rounded font-bold transition-all ${
                activeLayer === 1
                  ? 'bg-[#FFD700] text-[#001B3A] shadow-xs'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Input
            </button>
            <button
              onClick={() => setActiveLayer(2)}
              type="button"
              className={`px-3.5 py-2 rounded font-bold transition-all flex items-center gap-1.5 ${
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

      {/* Main Container */}
      <main className="flex-1 p-3 sm:p-5 max-w-4xl mx-auto w-full">
        {/* =========================================
            LAYER 1: BORANG INPUT DATA MENTAH
           ========================================= */}
        {activeLayer === 1 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Quick Actions Header */}
            <div className="bg-white p-4.5 rounded-xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#001B3A]">
                  Borang Input Repot Polis Bantuan
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddNewDraft}
                  className="flex items-center gap-1.5 text-[13px] px-3 py-2 rounded-lg bg-[#001B3A] hover:bg-[#002652] text-white border border-[#FFD700] font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#FFD700]" />
                  <span>+ Repot Baru</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetToSample}
                  className="flex items-center gap-1.5 text-[13px] px-3 py-2 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 font-bold cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-blue-700" />
                  <span>Isi Contoh</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center gap-1.5 text-[13px] px-3 py-2 rounded-lg bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-red-700" />
                  <span>Padam Semua</span>
                </button>
              </div>
            </div>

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

            {/* Senarai Draf Repot Semasa */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-black text-[#001B3A] uppercase tracking-wider">
                  Senarai Draf Repot Semasa ({drafts.length} dokumen)
                </h3>
                <span className="text-[11px] text-gray-500">Klik Edit untuk ubah repot</span>
              </div>
              <div className="max-h-[210px] overflow-y-auto space-y-2 pr-1">
                {[...drafts].reverse().map((d, revIdx) => {
                  const num = drafts.length - revIdx;
                  const isSelected = d.draftId === report.draftId;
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
                            {d.noRepot || `Draf Repot #${num}`} · {d.pengaduNama || 'Tiada Nama Pengadu'}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {d.tarikh} ({d.waktu}) · {d.balai}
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
                          title="Padam repot ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Form Fields Accordion / Card Groups */}
            <div className="bg-white p-5 sm:p-6 rounded-xl border-2 border-[#001B3A] shadow-sm space-y-6">
              {/* 1. Seksyen Balai */}
              <div>
                <h3 className="text-[15px] font-black text-[#001B3A] uppercase tracking-wider mb-3 pb-1 border-b border-gray-200 flex items-center justify-between">
                  <span>1. Maklumat Balai & Pendaftaran Repot</span>
                  <span className="text-[12px] text-gray-500 font-normal">Kolum Balai</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Balai <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="balai"
                      value={report.balai}
                      onChange={handleChange}
                      placeholder="Balai Polis Bantuan"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Daerah
                    </label>
                    <input
                      type="text"
                      name="daerah"
                      value={report.daerah}
                      onChange={handleChange}
                      placeholder="Melaka Tengah"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Kontinjen
                    </label>
                    <input
                      type="text"
                      name="kontinjen"
                      value={report.kontinjen}
                      onChange={handleChange}
                      placeholder="Melaka"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      No Repot <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="noRepot"
                      value={report.noRepot}
                      onChange={handleChange}
                      placeholder="PB/0148/2026"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Tarikh
                    </label>
                    <input
                      type="text"
                      name="tarikh"
                      value={report.tarikh}
                      onChange={handleChange}
                      placeholder="04/11/2026"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Waktu & Bahasa Diterima
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        name="waktu"
                        value={report.waktu}
                        onChange={handleChange}
                        placeholder="10:45"
                        className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                      <input
                        type="text"
                        name="bahasaDiterima"
                        value={report.bahasaDiterima}
                        onChange={handleChange}
                        placeholder="B. Melayu"
                        className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Butir-butir Penerima Repot */}
              <div>
                <h3 className="text-[15px] font-black text-[#001B3A] uppercase tracking-wider mb-3 pb-1 border-b border-gray-200">
                  2. Butir-butir Penerima Repot
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Nama Penerima <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="penerimaNama"
                      value={report.penerimaNama}
                      onChange={handleChange}
                      placeholder="AZLAN BIN KASSIM"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      No Personel
                    </label>
                    <input
                      type="text"
                      name="penerimaNoPersonel"
                      value={report.penerimaNoPersonel}
                      onChange={handleChange}
                      placeholder="PB 1042"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Pangkat
                    </label>
                    <input
                      type="text"
                      name="penerimaPangkat"
                      value={report.penerimaPangkat}
                      onChange={handleChange}
                      placeholder="KOPERAL PB"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Butir-butir Jurubahasa (Jika Ada) */}
              <div>
                <h3 className="text-[15px] font-black text-[#001B3A] uppercase tracking-wider mb-3 pb-1 border-b border-gray-200">
                  3. Butir-butir Jurubahasa (Jika Ada - Biarkan &apos;---&apos; jika tiada)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Nama Jurubahasa
                    </label>
                    <input
                      type="text"
                      name="jurubahasaNama"
                      value={report.jurubahasaNama}
                      onChange={handleChange}
                      placeholder="---"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      No K/P (Baru)
                    </label>
                    <input
                      type="text"
                      name="jurubahasaNoKp"
                      value={report.jurubahasaNoKp}
                      onChange={handleChange}
                      placeholder="---"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      No Polis / Tentera / Paspot
                    </label>
                    <input
                      type="text"
                      name="jurubahasaNoPolisTentera"
                      value={report.jurubahasaNoPolisTentera}
                      onChange={handleChange}
                      placeholder="---"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Butir-butir Pengadu */}
              <div>
                <h3 className="text-[15px] font-black text-[#001B3A] uppercase tracking-wider mb-3 pb-1 border-b border-gray-200">
                  4. Butir-butir Pengadu
                </h3>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Nama Pengadu <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="pengaduNama"
                      value={report.pengaduNama}
                      onChange={handleChange}
                      placeholder="MUHAMMAD HAFIZ BIN ABDULLAH"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-bold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        No. K/P (Baru) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="pengaduNoKp"
                        value={report.pengaduNoKp}
                        onChange={handleChange}
                        placeholder="020415-04-0321"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        No Polis / Tentera
                      </label>
                      <input
                        type="text"
                        name="pengaduNoPolisTentera"
                        value={report.pengaduNoPolisTentera}
                        onChange={handleChange}
                        placeholder="---"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        No Paspot
                      </label>
                      <input
                        type="text"
                        name="pengaduNoPaspot"
                        value={report.pengaduNoPaspot}
                        onChange={handleChange}
                        placeholder="---"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Jantina
                      </label>
                      <select
                        name="pengaduJantina"
                        value={report.pengaduJantina}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg bg-white"
                      >
                        <option value="LELAKI">LELAKI</option>
                        <option value="PEREMPUAN">PEREMPUAN</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Tarikh Lahir & Umur
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          name="pengaduTarikhLahir"
                          value={report.pengaduTarikhLahir}
                          onChange={handleChange}
                          placeholder="15/04/2002"
                          className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                        />
                        <input
                          type="text"
                          name="pengaduUmur"
                          value={report.pengaduUmur}
                          onChange={handleChange}
                          placeholder="24 TAHUN"
                          className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Keturunan & Warganegara
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          name="pengaduKeturunan"
                          value={report.pengaduKeturunan}
                          onChange={handleChange}
                          placeholder="MELAYU"
                          className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                        />
                        <input
                          type="text"
                          name="pengaduWarganegara"
                          value={report.pengaduWarganegara}
                          onChange={handleChange}
                          placeholder="WARGANEGARA MALAYSIA"
                          className="w-full px-2.5 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Pekerjaan
                    </label>
                    <input
                      type="text"
                      name="pengaduPekerjaan"
                      value={report.pengaduPekerjaan}
                      onChange={handleChange}
                      placeholder="PELAJAR UNIVERSITI (FKE)"
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[14px] font-bold text-gray-700 mb-1">
                      Alamat Tinggal <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      name="pengaduAlamatTinggal"
                      value={report.pengaduAlamatTinggal}
                      onChange={handleChange}
                      placeholder="ALAMAT KEDIAMAN PENGADU..."
                      className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Alamat Ibu Bapa
                      </label>
                      <textarea
                        rows={2}
                        name="pengaduAlamatIbuBapa"
                        value={report.pengaduAlamatIbuBapa}
                        onChange={handleChange}
                        placeholder="NO. 45, JALAN MERBAU 3, AYER KEROH..."
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Alamat Pejabat
                      </label>
                      <textarea
                        rows={2}
                        name="pengaduAlamatPejabat"
                        value={report.pengaduAlamatPejabat}
                        onChange={handleChange}
                        placeholder="---"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        No Tel (Rumah)
                      </label>
                      <input
                        type="text"
                        name="pengaduNoTelRumah"
                        value={report.pengaduNoTelRumah}
                        onChange={handleChange}
                        placeholder="---"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        No Tel (Bimbit) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="pengaduNoTelBimbit"
                        value={report.pengaduNoTelBimbit}
                        onChange={handleChange}
                        placeholder="017-6543210"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-bold text-gray-700 mb-1">
                        Emel
                      </label>
                      <input
                        type="email"
                        name="pengaduEmel"
                        value={report.pengaduEmel}
                        onChange={handleChange}
                        placeholder="contoh@emel.com"
                        className="w-full px-3 py-2.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. Keterangan Pengadu Menyatakan */}
              <div>
                <h3 className="text-[15px] font-black text-[#001B3A] uppercase tracking-wider mb-2 pb-1 border-b border-gray-200">
                  5. Keterangan : Pengadu Menyatakan :-
                </h3>
                <label className="block text-[13px] text-gray-600 mb-1.5">
                  Keterangan lengkap laporan kejadian dalam huruf besar seperti repot rasmi PDRM.
                </label>
                <textarea
                  rows={6}
                  required
                  name="keterangan"
                  value={report.keterangan}
                  onChange={handleChange}
                  placeholder="PADA 04/11/2026 KIRA-KIRA JAM 09:30 PAGI..."
                  className="w-full p-3.5 text-[15px] border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-mono leading-relaxed"
                />
              </div>
            </div>

            {/* Bottom Button to Layer 2 */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveLayer(2)}
                className="w-full py-4 px-6 rounded-xl bg-[#001B3A] hover:bg-[#002652] active:bg-[#00142b] text-white font-black text-[17px] shadow-lg transition-transform active:scale-[0.99] border-2 border-[#FFD700] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Eye className="w-5 h-5 text-[#FFD700]" />
                <span>Jana & Lihat Output A4</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================
            LAYER 2: HASIL OUTPUT SEBENAR & KONGSI
            PERSIS BORANG ASAL PDRM (SAIZ A4)
           ========================================= */}
        {activeLayer === 2 && (
          <div className="space-y-4 animate-fadeIn">
            {/* Top 3 Action Buttons: Kembali Edit, Hantar, Simpan */}
            <ActionBar
              onBackToEdit={() => setActiveLayer(1)}
              onSave={handleSaveToStorage}
              isSaved={isSaved}
              saveCountText={`${savedCount}/300`}
              orientation="portrait"
              paperSize="A4"
              shareTitle={shareTitle}
              shareText={shareText}
              emailSubject={emailSubject}
              emailBody={emailBody}
            />

            {/* Toast pemberitahuan simpan */}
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

            {/* Info & Tambah Repot Baru bar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-2xs text-xs">
              <div className="flex items-center gap-2 font-bold text-[#001B3A]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Semua Repot Semasa ({layer2Drafts.length} Dokumen A4 · Terbaharu Di Atas)</span>
              </div>
              <button
                type="button"
                onClick={handleAddNewDraft}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#001B3A] text-white font-bold hover:bg-[#002652] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>+ Tambah Repot Baru</span>
              </button>
            </div>

            {/* Multi-Report Official Police Report Document Preview Container */}
            <div className="print-scroll-container max-h-[1900px] overflow-y-auto space-y-6 pb-8">
              {[...layer2Drafts].reverse().map((doc, revIdx) => {
                const docNum = layer2Drafts.length - revIdx;
                return (
                  <div
                    key={doc.draftId}
                    className="space-y-2"
                    style={{
                      pageBreakAfter: revIdx < layer2Drafts.length - 1 ? 'always' : 'auto',
                      breakAfter: revIdx < layer2Drafts.length - 1 ? 'page' : 'auto',
                    }}
                  >
                    <div className="no-print max-w-[760px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs px-1">
                      <span className="font-bold text-[#001B3A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                        <span>Repot {docNum} drpd {layer2Drafts.length}</span>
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
                            setActiveDraftId(doc.draftId);
                            setActiveLayer(1);
                          }}
                          className="text-xs px-2.5 py-1 rounded bg-blue-100 text-[#001B3A] font-bold hover:bg-blue-200 cursor-pointer"
                        >
                          Edit Repot
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleDraft(doc.draftId)}
                          className="flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-red-100 text-red-800 hover:bg-red-200 font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Padam Repot Ini</span>
                        </button>
                      </div>
                    </div>

                    <div className="w-full overflow-x-auto pb-2 pt-1 flex justify-center bg-slate-100 p-2 sm:p-4 rounded-xl border border-slate-200 print-wrapper">
                      <div
                        className="print-area bg-white text-black shadow-lg relative select-none w-full max-w-[760px]"
                        style={{
                          width: '100%',
                          maxWidth: '760px',
                          minHeight: '280mm',
                          padding: '14mm 16mm',
                          backgroundColor: '#FFFFFF',
                          fontFamily: 'Arial, sans-serif',
                          boxSizing: 'border-box',
                          fontSize: '12.5px',
                          lineHeight: '1.5',
                          color: '#000000',
                          pageBreakAfter: revIdx < layer2Drafts.length - 1 ? 'always' : 'auto',
                          breakAfter: revIdx < layer2Drafts.length - 1 ? 'page' : 'auto',
                        }}
                      >
                        {/* 1. Header: Shield Logo at Top-Left & Bold 2 lines in Center */}
                        <div className="relative flex items-center justify-center mb-8 min-h-[96px]">
                          <div className="absolute left-0 top-0">
                            <ShieldLogo
                              customLogoUrl={settings.customLogoUrl}
                              agencyName={settings.agencyName}
                              agencyFullName={settings.agencyFullName}
                              size="md"
                            />
                          </div>

                          <div className="text-center">
                            <h2 className="text-[17px] sm:text-[18px] font-black tracking-wide text-black uppercase">
                              POLIS DIRAJA MALAYSIA
                            </h2>
                            <h3 className="text-[15px] sm:text-[16px] font-black tracking-wider text-black uppercase mt-0.5">
                              REPOT POLIS BANTUAN
                            </h3>
                          </div>
                        </div>

                        {/* 2. Seksyen Balai */}
                        <div className="mb-5">
                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Balai</span>
                            <span className="font-bold">:</span>
                            <span>{doc.balai}</span>

                            <span className="font-bold">Daerah</span>
                            <span className="font-bold">:</span>
                            <span>{doc.daerah}</span>

                            <span className="font-bold">Kontinjen</span>
                            <span className="font-bold">:</span>
                            <span>{doc.kontinjen}</span>

                            <span className="font-bold">No Repot</span>
                            <span className="font-bold">:</span>
                            <span className="font-bold">{doc.noRepot}</span>

                            <span className="font-bold">Tarikh</span>
                            <span className="font-bold">:</span>
                            <span>{doc.tarikh}</span>

                            <span className="font-bold">Waktu</span>
                            <span className="font-bold">:</span>
                            <span>{doc.waktu}</span>

                            <span className="font-bold">Bahasa Diterima</span>
                            <span className="font-bold">:</span>
                            <span>{doc.bahasaDiterima}</span>
                          </div>
                        </div>

                        {/* 3. Butir-butir Penerima Repot */}
                        <div className="mb-5">
                          <h4 className="font-bold text-black mb-1.5 text-[13px]">
                            Butir-butir Penerima Repot
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] print:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6] items-start">
                            {/* Lajur 1: Nama (sambung baki nama di bawah selari dengan "Nama" jika panjang) */}
                            <div className="break-words min-w-0">
                              <span className="inline-block w-[90px] font-bold">Nama</span>
                              <span className="inline-block w-[10px] font-bold">:</span>
                              <span className="break-words">{doc.penerimaNama || '---'}</span>
                            </div>
                            {/* Lajur 2 */}
                            <div className="grid grid-cols-[95px_10px_1fr] min-w-0">
                              <span className="font-bold">No Personel</span>
                              <span className="font-bold">:</span>
                              <span className="break-words">{doc.penerimaNoPersonel || '---'}</span>
                            </div>
                            {/* Lajur 3 */}
                            <div className="grid grid-cols-[65px_10px_1fr] min-w-0">
                              <span className="font-bold">Pangkat</span>
                              <span className="font-bold">:</span>
                              <span className="break-words">{doc.penerimaPangkat || '---'}</span>
                            </div>
                          </div>
                        </div>

                        {/* 4. Butir-butir Jurubahasa (Jika Ada) */}
                        <div className="mb-5">
                          <h4 className="font-bold text-black mb-1.5 text-[13px]">
                            Butir-butir Jurubahasa (Jika Ada)
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] print:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6] items-start">
                            <div className="break-words min-w-0">
                              <span className="inline-block w-[90px] font-bold">Nama</span>
                              <span className="inline-block w-[10px] font-bold">:</span>
                              <span className="break-words">{doc.jurubahasaNama || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[95px_10px_1fr] min-w-0">
                              <span className="font-bold">No K/P(Baru)</span>
                              <span className="font-bold">:</span>
                              <span className="break-words">{doc.jurubahasaNoKp || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[105px_10px_1fr] min-w-0">
                              <span className="font-bold">No Polis/Tentera</span>
                              <span className="font-bold">:</span>
                              <span className="break-words">{doc.jurubahasaNoPolisTentera || '---'}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6]">
                            <div className="grid grid-cols-[90px_10px_1fr]">
                              <span className="font-bold">No Paspot</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.jurubahasaNoPaspot || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[95px_10px_1fr]">
                              <span className="font-bold">Bahasa Asal</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.jurubahasaBahasaAsal || '---'}</span>
                            </div>
                            <div></div>
                          </div>

                          <div className="grid grid-cols-[90px_10px_1fr] leading-[1.6]">
                            <span className="font-bold">Alamat</span>
                            <span className="font-bold">:</span>
                            <span>{doc.jurubahasaAlamat || '---'}</span>
                          </div>
                        </div>

                        {/* 5. Butir-butir Pengadu */}
                        <div className="mb-5">
                          <h4 className="font-bold text-black mb-1.5 text-[13px]">
                            Butir-butir Pengadu
                          </h4>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Nama</span>
                            <span className="font-bold">:</span>
                            <span className="font-bold">{doc.pengaduNama || '---'}</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6]">
                            <div className="grid grid-cols-[110px_10px_1fr]">
                              <span className="font-bold">No. K/P (Baru)</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.pengaduNoKp || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[105px_10px_1fr]">
                              <span className="font-bold">No Polis/Tentera</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.pengaduNoPolisTentera || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[70px_10px_1fr]">
                              <span className="font-bold">No Paspot</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.pengaduNoPaspot || '---'}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6]">
                            <div className="grid grid-cols-[110px_10px_1fr]">
                              <span className="font-bold">No Sijil Beranak</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.pengaduNoSijilBeranak || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[105px_10px_1fr]">
                              <span className="font-bold">Jantina</span>
                              <span className="font-bold">:</span>
                              <span>{doc.pengaduJantina || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[70px_10px_1fr]">
                              <span className="font-bold">Tarikh Lahir</span>
                              <span className="font-bold">:</span>
                              <span>{doc.pengaduTarikhLahir || '---'}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6]">
                            <div className="grid grid-cols-[110px_10px_1fr]">
                              <span className="font-bold">Umur</span>
                              <span className="font-bold">:</span>
                              <span>{doc.pengaduUmur || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[105px_10px_1fr]">
                              <span className="font-bold">Keturunan</span>
                              <span className="font-bold">:</span>
                              <span>{doc.pengaduKeturunan || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[70px_10px_1fr]">
                              <span className="font-bold">Warganegara</span>
                              <span className="font-bold">:</span>
                              <span className="truncate">{doc.pengaduWarganegara || '---'}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Pekerjaan</span>
                            <span className="font-bold">:</span>
                            <span>{doc.pengaduPekerjaan || '---'}</span>
                          </div>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Alamat Tinggal</span>
                            <span className="font-bold">:</span>
                            <span>{doc.pengaduAlamatTinggal || '---'}</span>
                          </div>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Alamat IbuBapa</span>
                            <span className="font-bold">:</span>
                            <span>{doc.pengaduAlamatIbuBapa || '---'}</span>
                          </div>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Alamat Pejabat</span>
                            <span className="font-bold">:</span>
                            <span>{doc.pengaduAlamatPejabat || '---'}</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6]">
                            <div className="grid grid-cols-[110px_10px_1fr]">
                              <span className="font-bold">No Tel(Rumah)</span>
                              <span className="font-bold">:</span>
                              <span>{doc.pengaduNoTelRumah || '---'}</span>
                            </div>
                            <div></div>
                            <div className="grid grid-cols-[70px_10px_1fr]">
                              <span className="font-bold">No Tel(Bimbit)</span>
                              <span className="font-bold">:</span>
                              <span className="font-bold">{doc.pengaduNoTelBimbit || '---'}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-[120px_12px_1fr] leading-[1.6]">
                            <span className="font-bold">Emel</span>
                            <span className="font-bold">:</span>
                            <span>{doc.pengaduEmel || '---'}</span>
                          </div>
                        </div>

                        {/* 6. Pengadu Menyatakan */}
                        <div className="mt-7 mb-16">
                          <h4 className="font-bold text-black mb-2 text-[13px]">
                            Pengadu Menyatakan :-
                          </h4>
                          <div className="text-justify leading-relaxed whitespace-pre-wrap font-sans text-[12.5px] min-h-[160px] pl-0">
                            {doc.keterangan || 'TIADA KETERANGAN DIMASUKKAN.'}
                          </div>
                        </div>

                        {/* 7. Footer Paling Bawah Kiri */}
                        <div className="pt-8 mt-auto">
                          <p className="font-bold text-[11px] text-black">
                            Nota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

