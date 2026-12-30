import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2, Edit2, RotateCcw, Sparkles, Eye, Check, CheckCircle2 } from 'lucide-react';
import { PolimaRow, PolimaRenderLine, AppSettings } from '../types';
import { initialPolimaRows } from '../sampleData';
import { ActionBar } from './ActionBar';
import { PdrmWatermark } from './PdrmWatermark';
import { savePolimaPages, getSavedPolima } from '../services/storageService';
import { getLinesFromText } from '../utils/textUtils';

interface PolimaModuleProps {
  onBackToHome: () => void;
  settings: AppSettings;
}

export const PolimaModule: React.FC<PolimaModuleProps> = ({ onBackToHome, settings }) => {
  // Layer state: 1 = Input Form, 2 = Official Output
  const [activeLayer, setActiveLayer] = useState<1 | 2>(1);
  const [isSaved, setIsSaved] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number>(() => getSavedPolima().length);

  // Data rows (Autosaved to localStorage, unlimited rows supported)
  const [rows, setRows] = useState<PolimaRow[]>(() => {
    try {
      const saved = localStorage.getItem('pb_polima_rows');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return initialPolimaRows;
  });

  // Autosave to localStorage whenever rows change
  React.useEffect(() => {
    try {
      localStorage.setItem('pb_polima_rows', JSON.stringify(rows));
    } catch (e) {
      console.warn('Autosave error', e);
    }
  }, [rows]);

  // Form input state for adding/editing a row
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputMasa, setInputMasa] = useState('');
  const [inputCatatan, setInputCatatan] = useState('');
  const [inputJumlahJam, setInputJumlahJam] = useState('');

  // Auto-calculated next Bill number
  const nextBill = rows.length + 1;

  const handleAddOrUpdateRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCatatan.trim()) return;

    setIsSaved(false);
    if (editingId) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                masa: inputMasa.trim() || '-',
                catatan: inputCatatan.trim(),
                jumlahJam: inputJumlahJam.trim() || '-',
              }
            : r
        )
      );
      setEditingId(null);
    } else {
      // Unlimited rows can be added
      const newRow: PolimaRow = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        bill: rows.length + 1,
        masa: inputMasa.trim() || '-',
        catatan: inputCatatan.trim(),
        jumlahJam: inputJumlahJam.trim() || '-',
      };
      setRows((prev) => [...prev, newRow]);
    }

    // Reset input fields
    setInputMasa('');
    setInputCatatan('');
    setInputJumlahJam('');
  };

  const handleEditClick = (row: PolimaRow) => {
    setEditingId(row.id);
    setInputMasa(row.masa === '-' ? '' : row.masa);
    setInputCatatan(row.catatan);
    setInputJumlahJam(row.jumlahJam === '-' ? '' : row.jumlahJam);
  };

  const handleDeleteRow = (id: string) => {
    setIsSaved(false);
    setRows((prev) => {
      const filtered = prev.filter((r) => r.id !== id);
      return filtered.map((r, idx) => ({ ...r, bill: idx + 1 }));
    });
    if (editingId === id) {
      setEditingId(null);
      setInputMasa('');
      setInputCatatan('');
      setInputJumlahJam('');
    }
  };

  const handleResetToSample = () => {
    setIsSaved(false);
    setRows(initialPolimaRows);
    setEditingId(null);
  };

  const handleClearAll = () => {
    setIsSaved(false);
    setRows([]);
    setEditingId(null);
  };

  // Build flattened table rows with auto-split
  // Line 1 is aligned with Bil and Masa. Continuation lines have empty Bil and Masa.
  const allTableRows: PolimaRenderLine[] = [];

  rows.forEach((row, rIdx) => {
    const lines = getLinesFromText(row.catatan, 'bold 13px Arial', 330);
    // Line 0: First line with Bil and Masa
    allTableRows.push({
      rowKey: `${row.id}-line-0`,
      bill: (rIdx + 1).toString(),
      masa: row.masa || '-',
      catatanLine: lines[0] || '',
      isContinuation: false,
      sourceRowId: row.id,
    });

    // Continuation lines: Bil and Masa are empty
    for (let i = 1; i < lines.length; i++) {
      allTableRows.push({
        rowKey: `${row.id}-line-${i}`,
        bill: '',
        masa: '',
        catatanLine: lines[i],
        isContinuation: true,
        sourceRowId: row.id,
      });
    }
  });

  // Split into pages of exactly 9 table rows per A6 pocket book sheet
  const ROWS_PER_PAGE = 9;
  const totalPages = Math.max(1, Math.ceil(allTableRows.length / ROWS_PER_PAGE));
  const pages: { pageNum: number; displayRows: PolimaRenderLine[]; sourceRows: PolimaRow[] }[] = [];
  const rowMap = new Map(rows.map((r) => [r.id, r]));

  for (let p = 0; p < totalPages; p++) {
    const pageRows: PolimaRenderLine[] = [];
    const seenRowIds = new Set<string>();
    const sourceRows: PolimaRow[] = [];

    for (let i = 0; i < ROWS_PER_PAGE; i++) {
      const rowIdx = p * ROWS_PER_PAGE + i;
      const existing = allTableRows[rowIdx];
      if (existing) {
        pageRows.push(existing);
        if (existing.sourceRowId && !seenRowIds.has(existing.sourceRowId)) {
          seenRowIds.add(existing.sourceRowId);
          const original = rowMap.get(existing.sourceRowId);
          if (original) sourceRows.push(original);
        }
      } else {
        pageRows.push({
          rowKey: `empty-${p}-${i}`,
          bill: '',
          masa: '',
          catatanLine: '',
          isContinuation: false,
        });
      }
    }
    pages.push({ pageNum: p + 1, displayRows: pageRows, sourceRows });
  }

  const handleSaveToStorage = () => {
    const result = savePolimaPages(pages);
    setIsSaved(true);
    setSavedCount(result.count);
    const msg = result.wasRotated
      ? `Semua ${result.savedThisBatch} muka surat A6 disimpan! Had 1500 dicapai, rekod tertua dipadam (FIFO). (Jumlah: ${result.count}/1500)`
      : `Semua ${result.savedThisBatch} muka surat A6 berjaya disimpan ke Simpan Polima! (Jumlah: ${result.count}/1500)`;
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 4000);
  };

  // Generate WhatsApp text
  const currentDate = new Date().toLocaleDateString('ms-MY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const agencyShort = (settings.agencyName || '').trim();
  const pbLabel = agencyShort ? `Polis Bantuan ${agencyShort}` : 'Polis Bantuan';
  const shareTitle = `Buku Poket Polima - ${pbLabel} (${currentDate})`;
  const shareText = `*${pbLabel.toUpperCase()}*\n*BUKU POKET POLIMA*\nTarikh: ${currentDate}\nJumlah Baris: ${rows.length} (Halaman: 1 - ${totalPages})\n----------------------------------\n${rows
    .map((r) => `*${r.bill}. [${r.masa}]* ${r.catatan} _(${r.jumlahJam})_`)
    .join('\n')}\n----------------------------------\n*CEPAT DAN BETUL*\n_Janaan Rasmi ${pbLabel}_`;

  const emailSubject = `Catatan Buku Poket Polima - ${pbLabel} (${currentDate})`;
  const emailBody = `YBhg. Tuan/Puan,\n\nBerikut dikemukakan catatan harian dari Buku Poket Polima ${pbLabel}:\n\nTarikh: ${currentDate}\nJumlah Catatan: ${rows.length} baris (${totalPages} muka surat A6)\n\n${rows
    .map((r) => `Bill ${r.bill}. Masa: ${r.masa} | Jam: ${r.jumlahJam}\nCatatan: ${r.catatan}\n`)
    .join('\n')}\nSlogan: CEPAT DAN BETUL\n\nPejabat Keselamatan & ${pbLabel}`;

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
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1 text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFD700]" />
              <span className="hidden sm:inline">Menu Utama</span>
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-wide">
                Buku Poket Polima
              </h1>
            </div>
          </div>

          {/* Layer Switcher Tabs */}
          <div className="flex items-center p-1 bg-black/40 rounded-lg border border-white/20 text-xs">
            <button
              onClick={() => setActiveLayer(1)}
              type="button"
              className={`px-3 py-1.5 rounded font-bold transition-all ${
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
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1 ${
                activeLayer === 2
                  ? 'bg-[#FFD700] text-[#001B3A] shadow-xs'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Output</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-3 sm:p-5 max-w-4xl mx-auto w-full">
        {/* =========================================
            LAYER 1: BORANG INPUT DATA MENTAH
           ========================================= */}
        {activeLayer === 1 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Quick Actions Header */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#001B3A]">
                  Borang Catatan Buku Poket
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetToSample}
                  className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                  <span>Isi Contoh</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-red-700" />
                  <span>Kosongkan</span>
                </button>
              </div>
            </div>

            {/* Input Form Card */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border-2 border-[#001B3A] shadow-sm">
              <h3 className="text-xs font-bold text-[#001B3A] uppercase tracking-wider mb-3 flex items-center justify-between">
                <span>{editingId ? 'Kemaskini Baris' : 'Tambah Baris Baru'}</span>
                <span className="bg-[#FFD700] text-black px-2 py-0.5 rounded text-[11px] font-black">
                  Baris No: {editingId ? rows.find((r) => r.id === editingId)?.bill : nextBill}
                </span>
              </h3>

              <form onSubmit={handleAddOrUpdateRow} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Masa (Contoh: 08:00 atau 0800 - 1000)
                    </label>
                    <input
                      type="text"
                      value={inputMasa}
                      onChange={(e) => setInputMasa(e.target.value)}
                      placeholder="Contoh: 08:00"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Jumlah Jam (Contoh: 1 Jam, 2 Jam)
                    </label>
                    <input
                      type="text"
                      value={inputJumlahJam}
                      onChange={(e) => setInputJumlahJam(e.target.value)}
                      placeholder="Contoh: 1 Jam"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Catatan Aktiviti / Kejadian / Tugas <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={inputCatatan}
                    onChange={(e) => setInputCatatan(e.target.value)}
                    placeholder="Tuliskan catatan rondaan, pemeriksaan, penugasan pos atau sebarang aktiviti..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#001B3A] text-white font-bold text-sm hover:bg-[#002652] active:bg-[#00142b] border border-[#FFD700]"
                  >
                    {editingId ? (
                      <>
                        <Check className="w-4 h-4 text-[#FFD700]" />
                        <span>Simpan Perubahan</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#FFD700]" />
                        <span>Tambah Baris (+1)</span>
                      </>
                    )}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setInputMasa('');
                        setInputCatatan('');
                        setInputJumlahJam('');
                      }}
                      className="px-4 py-2.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-sm hover:bg-gray-300"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* List of Current Added Rows - Scrollable 3 items, newest first */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-[#001B3A] uppercase tracking-wider">
                  Senarai Baris Semasa ({rows.length} entri)
                </h3>
              </div>

              {rows.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  Tiada baris dimasukkan. Sila isi borang di atas atau klik &quot;Isi Contoh&quot;.
                </div>
              ) : (
                <div className="max-h-[290px] overflow-y-auto space-y-2 pr-1.5 scrollbar-thin">
                  {[...rows].reverse().map((row, idx) => (
                    <div
                      key={row.id}
                      className={`p-3 rounded-lg border flex items-start justify-between gap-3 transition-colors ${
                        editingId === row.id
                          ? 'border-[#001B3A] bg-blue-50/50 ring-1 ring-[#001B3A]'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#001B3A] text-[#FFD700] text-xs font-black flex items-center justify-center shrink-0">
                          {row.bill}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-[#800000]">
                              Masa: {row.masa || '-'}
                            </span>
                            <span className="text-gray-300">·</span>
                            <span className="text-xs text-gray-500 font-medium">
                              Jumlah Jam: {row.jumlahJam || '-'}
                            </span>
                            {idx === 0 && (
                              <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-bold">
                                Terbaharu
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-700 leading-relaxed">
                            {row.catatan}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditClick(row)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                          title="Edit baris ini"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          title="Padam baris ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Primary Button to Navigate to Layer 2 */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveLayer(2)}
                className="w-full py-4 px-6 rounded-xl bg-[#001B3A] hover:bg-[#002652] active:bg-[#00142b] text-white font-black text-base shadow-lg transition-transform active:scale-[0.99] border-2 border-[#FFD700] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Eye className="w-5 h-5 text-[#FFD700]" />
                <span>Jana & Lihat Output ({totalPages} Halaman A6)</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================
            LAYER 2: HASIL OUTPUT SEBENAR & KONGSI
            (Buka muka surat baharu jika output melebihi 9/9, output "Masa" berwarna maroon bold)
           ========================================= */}
        {activeLayer === 2 && (
          <div className="space-y-4 animate-fadeIn">
            {/* Top 3 Action Buttons: Kembali Edit, Hantar, Simpan */}
            <ActionBar
              onBackToEdit={() => setActiveLayer(1)}
              onSave={handleSaveToStorage}
              isSaved={isSaved}
              saveCountText={`${savedCount}/1500`}
              orientation="landscape"
              paperSize="A6"
              shareTitle={shareTitle}
              shareText={shareText}
              emailSubject={emailSubject}
              emailBody={emailBody}
            />

            {/* Toast pemberitahuan simpan */}
            {saveToast && (
              <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-lg animate-fadeIn">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FFD700]" />
                  <span>{saveToast}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSaveToast(null)}
                  className="text-white hover:text-gray-200 text-xs underline font-normal ml-2"
                >
                  Tutup
                </button>
              </div>
            )}

            {/* Minimalist Page Order & Scroll Info Bar */}
            <div className="no-print flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 shadow-2xs text-xs">
              <div className="flex items-center gap-2 font-bold text-[#001B3A]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Susunan Preview: Muka Surat Terbaharu Di Atas ({totalPages} Halaman A6)</span>
              </div>
              {totalPages > 3 && (
                <span className="text-[11px] text-gray-500 font-medium">
                  Paparan 3 halaman terbaharu (Skrol ke bawah untuk halaman terdahulu)
                </span>
              )}
            </div>

            {/* Multi-page Document Preview Container (3 Newest Pages Visible, Scrollable for Older Pages) */}
            <div className="print-scroll-container max-h-[1180px] overflow-y-auto pr-1.5 space-y-6 pb-6 scrollbar-thin">
              {[...pages].reverse().map((page, pageIdx) => (
                <div
                  key={page.pageNum}
                  className="space-y-2"
                  style={{
                    pageBreakAfter: pageIdx < pages.length - 1 ? 'always' : 'auto',
                    breakAfter: pageIdx < pages.length - 1 ? 'page' : 'auto',
                  }}
                >
                  {/* Top A6 Landscape Indicator (Screen only) */}
                  <div className="no-print max-w-[540px] mx-auto flex items-center justify-between text-xs text-gray-600 px-1">
                    <span className="font-bold text-[#001B3A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#001B3A]"></span>
                      <span>Halaman {page.pageNum} drpd {totalPages}</span>
                      {pageIdx === 0 && (
                        <span className="ml-1 text-[10px] bg-amber-200 text-[#001B3A] px-1.5 py-0.5 rounded font-black uppercase">
                          Terbaharu
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-gray-500 font-semibold">
                      A6 Lanskap (148mm × 105mm)
                    </span>
                  </div>

                  <div className="overflow-x-auto pb-2 print-wrapper">
                    <div
                      className="print-area bg-white text-black mx-auto shadow-sm border border-gray-300 relative select-none flex flex-col"
                      style={{
                        width: '100%',
                        maxWidth: '540px',
                        minHeight: '340px',
                        height: '340px',
                        padding: '10px 14px',
                        boxSizing: 'border-box',
                        backgroundColor: '#FFFFFF',
                        fontFamily: 'Arial, sans-serif',
                        pageBreakAfter: pageIdx < pages.length - 1 ? 'always' : 'auto',
                        breakAfter: pageIdx < pages.length - 1 ? 'page' : 'auto',
                      }}
                    >
                      {/* Center PDRM Crest Watermark (opacity 0.15) */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                        <PdrmWatermark
                          customWatermarkUrl={settings.customWatermarkUrl}
                          opacity={0.15}
                        />
                      </div>

                      {/* Table Container (1px solid #000, 100% width, table-layout: fixed) */}
                      <div className="relative z-10 w-full flex-1">
                        <table
                          className="w-full border-collapse border border-black text-black bg-transparent"
                          style={{
                            border: '1px solid #000000',
                            tableLayout: 'fixed',
                            width: '100%',
                          }}
                        >
                          <thead>
                            <tr className="border-b border-black text-[13px] font-black text-center bg-transparent">
                              <th
                                style={{ width: '12%', border: '1px solid #000000' }}
                                className="py-1.5 px-1 text-center font-black"
                              >
                                Bil.
                              </th>
                              <th
                                style={{ width: '20%', border: '1px solid #000000' }}
                                className="py-1.5 px-1.5 text-center font-black"
                              >
                                Masa
                              </th>
                              <th
                                style={{ width: '68%', border: '1px solid #000000' }}
                                className="py-1.5 px-2 text-center font-black"
                              >
                                Catatan
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {page.displayRows.map((row) => (
                              <tr
                                key={row.rowKey}
                                style={{ height: '28px', minHeight: '28px' }}
                                className="border-b border-black text-[13px]"
                              >
                                {/* Col 1: Bil (12%, center) */}
                                <td
                                  style={{ width: '12%', border: '1px solid #000000' }}
                                  className="text-center font-bold px-1 text-[13px]"
                                >
                                  {row.bill}
                                </td>

                                {/* Col 2: Masa (20%, center) - Berwarna Maroon & Bold */}
                                <td
                                  style={{ width: '20%', border: '1px solid #000000', color: '#800000' }}
                                  className="text-center px-1 font-black text-[#800000] text-[13px]"
                                >
                                  {row.masa}
                                </td>

                                {/* Col 3: Catatan (68%, left) with word wrap */}
                                <td
                                  style={{
                                    width: '68%',
                                    border: '1px solid #000000',
                                    wordBreak: 'break-word',
                                    overflowWrap: 'break-word',
                                  }}
                                  className={`text-left px-2 py-0.5 leading-snug align-middle text-[13px] font-bold text-black ${
                                    row.isContinuation ? 'pl-3.5' : ''
                                  }`}
                                >
                                  {row.catatanLine}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Document Footer:
                          "CEPAT DAN BETUL" di tengah, dan nombor muka surat di penjuru kanan bawah
                      */}
                      <div className="relative z-10 mt-2 pt-0.5 flex items-center justify-between text-black px-2">
                        <div className="w-8"></div>
                        <div className="text-center font-black tracking-widest text-[14px] uppercase">
                          CEPAT DAN BETUL
                        </div>
                        <div className="text-right font-black text-[15px] w-8">
                          {page.pageNum}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </main>
    </div>
  );
};
