import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2, Edit2, RotateCcw, Sparkles, Eye, Check, CheckCircle2 } from 'lucide-react';
import { StationDiaryRow, DiaryRenderLine, AppSettings } from '../types';
import { initialStationDiaryRows } from '../sampleData';
import { ActionBar } from './ActionBar';
import { saveStationDiaryPages, getSavedStationDiary } from '../services/storageService';

interface StationDiaryModuleProps {
  onBackToHome: () => void;
  settings: AppSettings;
}

export const StationDiaryModule: React.FC<StationDiaryModuleProps> = ({
  onBackToHome,
  settings,
}) => {
  const [activeLayer, setActiveLayer] = useState<1 | 2>(1);
  // Autosaved rows in localStorage
  const [rows, setRows] = useState<StationDiaryRow[]>(() => {
    try {
      const saved = localStorage.getItem('pb_station_diary_rows');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return initialStationDiaryRows;
  });

  // Autosave to localStorage on every change
  React.useEffect(() => {
    try {
      localStorage.setItem('pb_station_diary_rows', JSON.stringify(rows));
    } catch (e) {
      console.warn('Autosave error', e);
    }
  }, [rows]);

  const [isSaved, setIsSaved] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number>(() => getSavedStationDiary().length);

  // Form input state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputNoSiri, setInputNoSiri] = useState('');
  const [inputTarikhMasa, setInputTarikhMasa] = useState('');
  const [inputNamaNo, setInputNamaNo] = useState('');
  const [inputNoBuku, setInputNoBuku] = useState('');
  const [inputTajuk, setInputTajuk] = useState('');
  const [inputCatatan, setInputCatatan] = useState('');

  // Auto calculate next No Siri (unlimited rows supported)
  const nextSiri = (rows.length + 1).toString();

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
                noSiri: inputNoSiri.trim() || r.noSiri,
                tarikhMasa: inputTarikhMasa.trim() || '-',
                namaNo: inputNamaNo.trim() || '-',
                noBuku: inputNoBuku.trim() || '-',
                tajuk: inputTajuk.trim() || '-',
                catatan: inputCatatan.trim(),
              }
            : r
        )
      );
      setEditingId(null);
    } else {
      const newRow: StationDiaryRow = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        noSiri: inputNoSiri.trim() || (rows.length + 1).toString(),
        tarikhMasa: inputTarikhMasa.trim() || '-',
        namaNo: inputNamaNo.trim() || '-',
        noBuku: inputNoBuku.trim() || '-',
        tajuk: inputTajuk.trim() || '-',
        catatan: inputCatatan.trim(),
      };
      setRows((prev) => [...prev, newRow]);
    }

    // Reset fields
    setInputNoSiri('');
    setInputTarikhMasa('');
    setInputNamaNo('');
    setInputNoBuku('');
    setInputTajuk('');
    setInputCatatan('');
  };

  const handleEditClick = (row: StationDiaryRow) => {
    setEditingId(row.id);
    setInputNoSiri(row.noSiri);
    setInputTarikhMasa(row.tarikhMasa === '-' ? '' : row.tarikhMasa);
    setInputNamaNo(row.namaNo === '-' ? '' : row.namaNo);
    setInputNoBuku(row.noBuku === '-' ? '' : row.noBuku);
    setInputTajuk(row.tajuk === '-' ? '' : row.tajuk);
    setInputCatatan(row.catatan);
  };

  const handleDeleteRow = (id: string) => {
    setIsSaved(false);
    setRows((prev) => {
      const filtered = prev.filter((r) => r.id !== id);
      return filtered.map((r, idx) => ({ ...r, noSiri: (idx + 1).toString() }));
    });
    if (editingId === id) {
      setEditingId(null);
      setInputNoSiri('');
      setInputTarikhMasa('');
      setInputNamaNo('');
      setInputNoBuku('');
      setInputTajuk('');
      setInputCatatan('');
    }
  };

  const handleResetToSample = () => {
    setIsSaved(false);
    setRows(initialStationDiaryRows);
    setEditingId(null);
  };

  const handleClearAll = () => {
    setIsSaved(false);
    setRows([]);
    setEditingId(null);
  };

  // Dynamic agency names
  const agencyShort = (settings.agencyName || '').trim();
  const agencyFull = (settings.agencyFullName || '').trim();

  // Build authentic physical ledger rows with continuation lines (split 45-55 chars)
  const allLedgerRows: DiaryRenderLine[] = [];

  rows.forEach((row, rowIdx) => {
    // Teks catatan disingkatkan 45-55 aksara sebaris
    const words = row.catatan.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      if (currentLine.length + word.length + 1 <= 55) {
        currentLine = currentLine ? `${currentLine} ${word}` : word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
    // Line 0: Primary line with full row details
    allLedgerRows.push({
      key: `${row.id}-line-0`,
      noSiri: row.noSiri || (rowIdx + 1).toString(),
      tarikhMasa: row.tarikhMasa,
      namaNo: row.namaNo,
      noBuku: row.noBuku,
      tajuk: row.tajuk,
      catatanLine: lines[0] || '',
      isContinuation: false,
      sourceRowId: row.id,
    });

    // Continuation lines: columns 1-5 are blank, column 6 displays continuation text
    for (let i = 1; i < lines.length; i++) {
      allLedgerRows.push({
        key: `${row.id}-line-${i}`,
        noSiri: '',
        tarikhMasa: '',
        namaNo: '',
        noBuku: '',
        tajuk: '',
        catatanLine: lines[i],
        isContinuation: true,
        sourceRowId: row.id,
      });
    }
  });

  // Layer 2 Output: Setiap 11 baris akan membuka muka surat baharu (ROWS_PER_PAGE = 11)
  const ROWS_PER_PAGE = 11;
  interface DiaryPageData {
    pageNum: number;
    displayRows: DiaryRenderLine[];
    sourceRows: StationDiaryRow[];
  }
  const diaryPages: DiaryPageData[] = [];
  const rowMap = new Map(rows.map((r) => [r.id, r]));

  if (allLedgerRows.length === 0) {
    const emptyRows: DiaryRenderLine[] = Array.from({ length: ROWS_PER_PAGE }, (_, idx) => ({
      key: `empty-p1-${idx}`,
      noSiri: '',
      tarikhMasa: '',
      namaNo: '',
      noBuku: '',
      tajuk: '',
      catatanLine: '',
      isContinuation: false,
    }));
    diaryPages.push({ pageNum: 1, displayRows: emptyRows, sourceRows: [] });
  } else {
    for (let i = 0; i < allLedgerRows.length; i += ROWS_PER_PAGE) {
      const chunk = allLedgerRows.slice(i, i + ROWS_PER_PAGE);
      const seenRowIds = new Set<string>();
      const sourceRows: StationDiaryRow[] = [];
      chunk.forEach((line) => {
        if (line.sourceRowId && !seenRowIds.has(line.sourceRowId)) {
          seenRowIds.add(line.sourceRowId);
          const original = rowMap.get(line.sourceRowId);
          if (original) sourceRows.push(original);
        }
      });

      // Pad to 11 rows if chunk has fewer than 11 rows to maintain authentic ledger appearance
      while (chunk.length < ROWS_PER_PAGE) {
        chunk.push({
          key: `pad-${i}-${chunk.length}`,
          noSiri: '',
          tarikhMasa: '',
          namaNo: '',
          noBuku: '',
          tajuk: '',
          catatanLine: '',
          isContinuation: false,
        });
      }
      diaryPages.push({
        pageNum: Math.floor(i / ROWS_PER_PAGE) + 1,
        displayRows: chunk,
        sourceRows,
      });
    }
  }

  const totalDiaryPages = diaryPages.length;

  const handleSaveToStorage = () => {
    const result = saveStationDiaryPages(diaryPages);
    setIsSaved(true);
    setSavedCount(result.count);
    const msg = result.wasRotated
      ? `Semua ${result.savedThisBatch} muka surat A4 disimpan! Had 1500 dicapai, rekod tertua dipadam (FIFO). (Jumlah: ${result.count}/1500)`
      : `Semua ${result.savedThisBatch} muka surat A4 berjaya disimpan ke Simpan SD! (Jumlah: ${result.count}/1500)`;
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 4000);
  };

  // Share texts
  const currentDate = new Date().toLocaleDateString('ms-MY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const pbShort = agencyShort ? `Polis Bantuan ${agencyShort}` : 'Polis Bantuan';
  const pbFull = agencyFull ? `Polis Bantuan ${agencyFull}` : pbShort;
  const shareTitle = `Buku Station Diary POL. 40 - ${pbShort} (${currentDate})`;
  const shareText = `*${pbShort.toUpperCase()}*\n*BUKU STATION DIARY (POL. 40)*\nPTKPN BHG. A 115\nTarikh: ${currentDate}\n----------------------------------\n${rows
    .map(
      (r) =>
        `*No. ${r.noSiri} [${r.tarikhMasa}]* _${r.tajuk}_\nOleh: ${r.namaNo} | Ruj: ${r.noBuku}\n${r.catatan}\n`
    )
    .join('\n')}\n----------------------------------\n_Janaan Rasmi ${pbShort}_`;

  const emailSubject = `Buku Station Diary POL. 40 - ${pbShort} (${currentDate})`;
  const emailBody = `PERHARIAN BALAI (POL. 40)\nPTKPN BHG. A 115\n${pbFull}\n\nTarikh: ${currentDate}\nJumlah Catatan: ${rows.length} entri\n\n${rows
    .map(
      (r) =>
        `No. Siri: ${r.noSiri}\nTarikh & Masa: ${r.tarikhMasa}\nNama & No: ${r.namaNo}\nNo. Buku/Rujukan: ${r.noBuku}\nTajuk: ${r.tajuk}\nCatatan: ${r.catatan}\n----------------------------------`
    )
    .join('\n\n')}\n\nPejabat Keselamatan & ${pbShort}`;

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
      {/* Top App Bar */}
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
                Buku Station Diary
              </h1>
              <p className="text-[10px] sm:text-xs text-gray-300">
                Perharian Balai (POL. 40 / PTKPN BHG. A 115)
              </p>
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

      {/* Main Container */}
      <main className="flex-1 p-3 sm:p-5 max-w-4xl mx-auto w-full">
        {/* =========================================
            LAYER 1: BORANG INPUT DATA MENTAH
           ========================================= */}
        {activeLayer === 1 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Header & Quick Action */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#001B3A]">
                  Borang Catatan Perharian Balai (POL. 40)
                </h2>
                <p className="text-xs text-gray-500">
                  Status: <strong className="text-[#001B3A]">{rows.length}</strong> entri diisi ({totalDiaryPages} muka surat)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetToSample}
                  className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                  <span>Isi Contoh Diary</span>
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
                <span>{editingId ? 'Kemaskini Catatan Diary' : 'Tambah Catatan Baru'}</span>
                <span className="bg-[#FFD700] text-black px-2 py-0.5 rounded text-[11px] font-black">
                  No. Siri: {editingId ? rows.find((r) => r.id === editingId)?.noSiri : nextSiri}
                </span>
              </h3>

              <form onSubmit={handleAddOrUpdateRow} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      No. Siri
                    </label>
                    <input
                      type="text"
                      value={inputNoSiri || nextSiri}
                      onChange={(e) => setInputNoSiri(e.target.value)}
                      placeholder="1"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Tarikh & Masa Catatan Dibuat <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={inputTarikhMasa}
                      onChange={(e) => setInputTarikhMasa(e.target.value)}
                      placeholder="04/11/2026 08:00"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nama & No. yg. Membuat Catatan <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={inputNamaNo}
                      onChange={(e) => setInputNamaNo(e.target.value)}
                      placeholder="Kpl/PB 1042 Azlan"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      No. di dlm Buku yg Bers/kutan dgn. Perkara
                    </label>
                    <input
                      type="text"
                      value={inputNoBuku}
                      onChange={(e) => setInputNoBuku(e.target.value)}
                      placeholder="Contoh: SD 101/26 atau ---"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Tajuk Catatan <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={inputTajuk}
                      onChange={(e) => setInputTajuk(e.target.value)}
                      placeholder="Contoh: SERAH MENYERAH TUGAS SYIF"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Cttn Ringkas / Penuh Berkenaan Dgn Aktiviti Atau Kejadian <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={inputCatatan}
                    onChange={(e) => setInputCatatan(e.target.value)}
                    placeholder="Tuliskan catatan penuh aktiviti, rondaan, penerimaan tugas, atau sebarang kejadian balai..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#001B3A] text-white font-bold text-sm hover:bg-[#002652] active:bg-[#00142b] border border-[#FFD700] cursor-pointer"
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
                        setInputNoSiri('');
                        setInputTarikhMasa('');
                        setInputNamaNo('');
                        setInputNoBuku('');
                        setInputTajuk('');
                        setInputCatatan('');
                      }}
                      className="px-4 py-2.5 rounded-lg bg-gray-200 text-gray-700 font-bold text-sm hover:bg-gray-300"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* List of Current Diary Entries - Scrollable ~3 rows, Newest-First */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-[#001B3A] uppercase tracking-wider">
                  Senarai Baris Semasa ({rows.length} entri)
                </h3>
              </div>

              {rows.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  Tiada catatan dimasukkan. Sila isi borang di atas atau klik &quot;Isi Contoh Diary&quot;.
                </div>
              ) : (
                <div className="max-h-[310px] overflow-y-auto space-y-2 pr-1.5 scrollbar-thin">
                  {[...rows].reverse().map((row) => (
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
                          {row.noSiri}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                            <span className="text-xs font-bold text-black uppercase">
                              {row.tajuk}
                            </span>
                            <span className="text-gray-300">·</span>
                            <span className="text-[11px] text-gray-600">
                              {row.tarikhMasa}
                            </span>
                            <span className="text-gray-300">·</span>
                            <span className="text-[11px] text-blue-900 font-semibold">
                              Oleh: {row.namaNo}
                            </span>
                            {row.noBuku && row.noBuku !== '-' && (
                              <>
                                <span className="text-gray-300">·</span>
                                <span className="text-[11px] text-gray-500">
                                  Ruj: {row.noBuku}
                                </span>
                              </>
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
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit entri ini"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          title="Padam entri ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Button to Layer 2 */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveLayer(2)}
                className="w-full py-4 px-6 rounded-xl bg-[#001B3A] hover:bg-[#002652] active:bg-[#00142b] text-white font-black text-base shadow-lg transition-transform active:scale-[0.99] border-2 border-[#FFD700] flex items-center justify-center gap-2"
              >
                <Eye className="w-5 h-5 text-[#FFD700]" />
                <span>Jana & Lihat Output</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================
            LAYER 2: HASIL OUTPUT SEBENAR & KONGSI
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
              paperSize="A4"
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
                <span>Susunan Preview: Muka Surat Terbaharu Di Atas ({totalDiaryPages} Muka Surat A4)</span>
              </div>
              {totalDiaryPages > 3 && (
                <span className="text-[11px] text-gray-500 font-medium">
                  Paparan 3 halaman terbaharu (Skrol ke bawah untuk halaman terdahulu)
                </span>
              )}
            </div>

            {/* Document Preview (Landscape POL. 40 format - 3 Newest Pages Visible, Scrollable for Older Pages) */}
            <div className="print-scroll-container max-h-[1920px] overflow-y-auto pr-1.5 space-y-6 pb-6 scrollbar-thin">
              {[...diaryPages].reverse().map((page, pageIdx) => (
                <div
                  key={`diary-page-${page.pageNum}`}
                  className="space-y-2"
                  style={{
                    pageBreakAfter: pageIdx < totalDiaryPages - 1 ? 'always' : 'auto',
                    breakAfter: pageIdx < totalDiaryPages - 1 ? 'page' : 'auto',
                  }}
                >
                  {/* Page Indicator (Screen only) */}
                  <div className="no-print max-w-[1100px] mx-auto flex items-center justify-between text-xs text-gray-600 px-1">
                    <span className="font-bold text-[#001B3A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#001B3A]"></span>
                      <span>Muka Surat {page.pageNum} daripada {totalDiaryPages}</span>
                      {pageIdx === 0 && (
                        <span className="ml-1 text-[10px] bg-amber-200 text-[#001B3A] px-1.5 py-0.5 rounded font-black uppercase">
                          Terbaharu
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-gray-500 font-semibold">
                      Buku Station Diary POL. 40 (11 Baris Selembar)
                    </span>
                  </div>

                  <div className="overflow-x-auto pb-2 print-wrapper">
                    <div
                      className="print-area bg-white text-black mx-auto shadow-sm border border-gray-300 select-none"
                      style={{
                        width: '100%',
                        minWidth: '920px',
                        maxWidth: '1100px',
                        padding: '24px 32px',
                        backgroundColor: '#FFFFFF',
                        fontFamily: 'Arial, sans-serif',
                        pageBreakAfter: pageIdx < totalDiaryPages - 1 ? 'always' : 'auto',
                        breakAfter: pageIdx < totalDiaryPages - 1 ? 'page' : 'auto',
                      }}
                    >
                      {/* Header:
                          Top Right: "PTKPN BHG. A 115", "(POL. 40)", and "Muka Surat X / Y"
                          Top Left: "PERHARIAN BALAI" & Polis Bantuan Agensi
                      */}
                      <div className="flex items-start justify-between mb-2 pb-1 border-b border-black">
                        <div>
                          <h2 className="text-lg font-black tracking-wide text-black uppercase">
                            PERHARIAN BALAI
                          </h2>
                          <p className="text-[13px] font-bold text-gray-700">
                            POLIS BANTUAN {agencyShort.toUpperCase()} ({agencyFull})
                          </p>
                        </div>
                        <div className="text-right text-sm text-black leading-tight">
                          <p className="font-bold">PTKPN BHG. A 115</p>
                          <p className="font-bold">(POL. 40)</p>
                          <p className="text-[12px] text-gray-700 font-bold mt-0.5">
                            Muka Surat {page.pageNum} drpd {totalDiaryPages}
                          </p>
                        </div>
                      </div>

                      {/* Table with 1px solid #000 and 6 specific column widths:
                          Lajur 1: 6%
                          Lajur 2: 10%
                          Lajur 3: 11%
                          Lajur 4: 11%
                          Lajur 5: 14%
                          Lajur 6: 48%
                      */}
                      <table
                        className="w-full border-collapse text-black bg-white"
                        style={{
                          border: '1px solid #000000',
                          tableLayout: 'fixed',
                        }}
                      >
                        <thead>
                          <tr className="text-[13px] font-bold text-center leading-snug bg-gray-50/50">
                            <th
                              style={{ width: '6%', border: '1px solid #000000' }}
                              className="p-2 align-top"
                            >
                              No. Siri
                            </th>
                            <th
                              style={{ width: '10%', border: '1px solid #000000' }}
                              className="p-2 align-top"
                            >
                              Tarikh & masa catatan dibuat
                            </th>
                            <th
                              style={{ width: '11%', border: '1px solid #000000' }}
                              className="p-2 align-top"
                            >
                              Nama & No. yg. membuat catatan ini
                            </th>
                            <th
                              style={{ width: '11%', border: '1px solid #000000' }}
                              className="p-2 align-top"
                            >
                              No. di dlm buku yg bers/kutan dgn. perkara
                            </th>
                            <th
                              style={{ width: '14%', border: '1px solid #000000' }}
                              className="p-2 align-top"
                            >
                              Tajuk
                            </th>
                            <th
                              style={{ width: '48%', border: '1px solid #000000' }}
                              className="p-2 align-top text-left font-normal"
                            >
                              <strong className="font-bold block">
                                Cttn ringkas berkenaan dgn aktiviti atau kejadian
                              </strong>
                              <span className="text-[12px]">
                                (Sekiranya catatan bukan sebagai rujukan, hendaklah ditulis dgn penuhnya dalam ruangan ini)
                              </span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {page.displayRows.map((ledgerRow) => (
                            <tr
                              key={ledgerRow.key}
                              style={{ minHeight: '42px', height: '42px' }}
                              className="text-[13px] leading-tight"
                            >
                              {/* Lajur 1: No Siri (6%, center) */}
                              <td
                                style={{ width: '6%', border: '1px solid #000000' }}
                                className="text-center font-bold px-1 align-top pt-2"
                              >
                                {ledgerRow.noSiri}
                              </td>

                              {/* Lajur 2: Tarikh & masa catatan dibuat (10%, center) - MAROON BOLD */}
                              <td
                                style={{ width: '10%', border: '1px solid #000000', color: '#800000' }}
                                className="text-center px-1 align-top pt-2 font-bold text-[#800000]"
                              >
                                {ledgerRow.tarikhMasa}
                              </td>

                              {/* Lajur 3: Nama & No (11%, center) */}
                              <td
                                style={{ width: '11%', border: '1px solid #000000' }}
                                className="text-center px-1.5 align-top pt-2 font-medium"
                              >
                                {ledgerRow.namaNo}
                              </td>

                              {/* Lajur 4: No di dlm buku (11%, center) */}
                              <td
                                style={{ width: '11%', border: '1px solid #000000' }}
                                className="text-center px-1.5 align-top pt-2"
                              >
                                {ledgerRow.noBuku}
                              </td>

                              {/* Lajur 5: Tajuk (14%, left) */}
                              <td
                                style={{ width: '14%', border: '1px solid #000000' }}
                                className="text-left px-2 align-top pt-2 font-bold"
                              >
                                {ledgerRow.tajuk}
                              </td>

                              {/* Lajur 6: Catatan ringkas / penuh (48%, left) with word wrap */}
                              <td
                                style={{
                                  width: '48%',
                                  border: '1px solid #000000',
                                  wordBreak: 'break-word',
                                  overflowWrap: 'break-word',
                                }}
                                className={`text-left px-2.5 py-1.5 align-top font-bold text-black ${
                                  ledgerRow.isContinuation ? 'pl-5' : ''
                                }`}
                              >
                                {ledgerRow.catatanLine}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
