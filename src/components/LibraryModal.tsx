import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  ShieldAlert,
  ClipboardList,
  Calendar,
  Download,
  Upload,
  Printer,
  Search,
  Eye,
  CheckCircle2,
  Trash2,
  FolderOpen,
  FolderCheck,
} from 'lucide-react';
import {
  LibraryCategory,
  SavedPolimaItem,
  SavedFormalItem,
  SavedPoliceItem,
  SavedStationDiaryItem,
  PolimaRenderLine,
  DiaryRenderLine,
  STORAGE_LIMITS,
  AppSettings,
} from '../types';
import {
  getSavedPolima,
  getSavedFormal,
  getSavedPolice,
  getSavedStationDiary,
  deleteSavedPolima,
  deleteSavedFormal,
  deleteSavedPolice,
  deleteSavedStationDiary,
  exportAllDataAsJSON,
  buildBackupJsonExport,
  importDataFromJSON,
} from '../services/storageService';
import {
  DeviceFolderStatus,
  FolderJsonFileEntry,
  getDeviceFolderStatus,
  listJsonFilesInPermittedFolder,
  requestDeviceFolderAccess,
  saveBlobToPermittedFolder,
  saveFallbackFolderLabel,
} from '../services/deviceFolderService';
import { ShieldLogo } from './ShieldLogo';
import { PdrmWatermark } from './PdrmWatermark';
import { getLinesFromText } from '../utils/textUtils';
import { PrintPreviewModal } from './PrintPreviewModal';

interface LibraryModalProps {
  initialCategory?: LibraryCategory;
  onBackToHome: () => void;
  settings: AppSettings;
}

function buildPolimaPagesForReader(item: SavedPolimaItem): { pageNum: number; displayRows: PolimaRenderLine[] }[] {
  if (item.displayRows && item.displayRows.length > 0) {
    return [{ pageNum: item.pageNumber, displayRows: item.displayRows }];
  }

  const allTableRows: PolimaRenderLine[] = [];
  item.rows.forEach((row, rIdx) => {
    const lines = getLinesFromText(row.catatan || '', 'bold 13px Arial', 330);
    allTableRows.push({
      rowKey: `${row.id}-line-0`,
      bill: (row.bill || rIdx + 1).toString(),
      masa: row.masa || '-',
      catatanLine: lines[0] || '',
      isContinuation: false,
    });
    for (let i = 1; i < lines.length; i++) {
      allTableRows.push({
        rowKey: `${row.id}-line-${i}`,
        bill: '',
        masa: '',
        catatanLine: lines[i],
        isContinuation: true,
      });
    }
  });

  const ROWS_PER_PAGE = 9;
  const total = Math.max(1, Math.ceil(allTableRows.length / ROWS_PER_PAGE));
  const pages: { pageNum: number; displayRows: PolimaRenderLine[] }[] = [];
  for (let p = 0; p < total; p++) {
    const pageRows: PolimaRenderLine[] = [];
    for (let i = 0; i < ROWS_PER_PAGE; i++) {
      const existing = allTableRows[p * ROWS_PER_PAGE + i];
      pageRows.push(
        existing || {
          rowKey: `empty-${p}-${i}`,
          bill: '',
          masa: '',
          catatanLine: '',
          isContinuation: false,
        }
      );
    }
    pages.push({ pageNum: total === 1 ? item.pageNumber : p + 1, displayRows: pageRows });
  }
  return pages;
}

function buildDiaryPagesForReader(item: SavedStationDiaryItem): { pageNum: number; displayRows: DiaryRenderLine[] }[] {
  if (item.displayRows && item.displayRows.length > 0) {
    return [{ pageNum: item.pageNumber, displayRows: item.displayRows }];
  }

  const allLedgerRows: DiaryRenderLine[] = [];
  item.rows.forEach((row, rowIdx) => {
    const words = (row.catatan || '').split(' ');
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

    allLedgerRows.push({
      key: `${row.id}-line-0`,
      noSiri: row.noSiri || (rowIdx + 1).toString(),
      tarikhMasa: row.tarikhMasa,
      namaNo: row.namaNo,
      noBuku: row.noBuku,
      tajuk: row.tajuk,
      catatanLine: lines[0] || '',
      isContinuation: false,
    });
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
      });
    }
  });

  const ROWS_PER_PAGE = 11;
  const pages: { pageNum: number; displayRows: DiaryRenderLine[] }[] = [];
  if (allLedgerRows.length === 0) {
    pages.push({
      pageNum: item.pageNumber,
      displayRows: Array.from({ length: ROWS_PER_PAGE }, (_, idx) => ({
        key: `empty-${idx}`,
        noSiri: '',
        tarikhMasa: '',
        namaNo: '',
        noBuku: '',
        tajuk: '',
        catatanLine: '',
        isContinuation: false,
      })),
    });
    return pages;
  }

  for (let i = 0; i < allLedgerRows.length; i += ROWS_PER_PAGE) {
    const chunk = allLedgerRows.slice(i, i + ROWS_PER_PAGE);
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
    pages.push({
      pageNum: allLedgerRows.length <= ROWS_PER_PAGE ? item.pageNumber : Math.floor(i / ROWS_PER_PAGE) + 1,
      displayRows: chunk,
    });
  }
  return pages;
}

export const LibraryModal: React.FC<LibraryModalProps> = ({
  initialCategory = 'polima',
  onBackToHome,
  settings,
}) => {
  const [activeCategory, setActiveCategory] = useState<LibraryCategory>(initialCategory);
  const [searchTerm, setSearchTerm] = useState('');

  // Selected item to view in full authentic reader
  const [selectedPolima, setSelectedPolima] = useState<SavedPolimaItem | null>(null);
  const [selectedFormal, setSelectedFormal] = useState<SavedFormalItem | null>(null);
  const [selectedPolice, setSelectedPolice] = useState<SavedPoliceItem | null>(null);
  const [selectedDiary, setSelectedDiary] = useState<SavedStationDiaryItem | null>(null);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  // Data lists
  const [polimaList, setPolimaList] = useState<SavedPolimaItem[]>([]);
  const [formalList, setFormalList] = useState<SavedFormalItem[]>([]);
  const [policeList, setPoliceList] = useState<SavedPoliceItem[]>([]);
  const [diaryList, setDiaryList] = useState<SavedStationDiaryItem[]>([]);
  const [notification, setNotification] = useState<{ text: string; isError?: boolean } | null>(null);
  const [folderStatus, setFolderStatus] = useState<DeviceFolderStatus | null>(null);
  const [folderFiles, setFolderFiles] = useState<FolderJsonFileEntry[]>([]);
  const [showFolderPanel, setShowFolderPanel] = useState(false);
  const fallbackDirInputRef = React.useRef<HTMLInputElement>(null);

  // Refresh data from storage
  const loadData = () => {
    setPolimaList(getSavedPolima());
    setFormalList(getSavedFormal());
    setPoliceList(getSavedPolice());
    setDiaryList(getSavedStationDiary());
  };

  const refreshFolderInfo = async () => {
    const status = await getDeviceFolderStatus();
    setFolderStatus(status);
    if (status.permissionState === 'granted' && status.supported) {
      const listed = await listJsonFilesInPermittedFolder();
      if (listed.ok) {
        setFolderFiles(listed.files);
      }
    }
  };

  useEffect(() => {
    loadData();
    void refreshFolderInfo();
  }, []);

  const showNotice = (text: string, isError = false) => {
    setNotification({ text, isError });
    setTimeout(() => setNotification(null), 4200);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importDataFromJSON(content);
      if (res.success) {
        loadData();
        showNotice(res.message || 'Data sandaran berjaya dipulihkan sepenuhnya!');
      } else {
        showNotice(res.message || 'Gagal memulihkan fail sandaran.', true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportClick = () => {
    exportAllDataAsJSON(settings.agencyName || 'UTeM');
    showNotice('Fail sandaran .json berjaya dieksport ke peranti anda.');
  };

  const handleGrantFolderAccess = async () => {
    const res = await requestDeviceFolderAccess();
    if (res.ok) {
      showNotice(res.message);
      await refreshFolderInfo();
      setShowFolderPanel(true);
    } else if (res.requiresFallbackPicker) {
      showNotice(res.message, true);
      fallbackDirInputRef.current?.click();
    } else {
      showNotice(res.message, true);
    }
  };

  const handleSaveBackupToFolder = async () => {
    const { filename, jsonStr } = buildBackupJsonExport(settings.agencyName || 'UTeM', true);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const res = await saveBlobToPermittedFolder(blob, filename, true);
    if (res.ok) {
      showNotice(res.message);
      await refreshFolderInfo();
    } else {
      exportAllDataAsJSON(settings.agencyName || 'UTeM');
      showNotice(`${res.message} Fail dimuat turun ke peranti secara standard.`);
    }
  };

  const handlePrintDocument = (orientation: 'portrait' | 'landscape', paperSize: 'A4' | 'A6' = 'A4') => {
    document.body.classList.remove('print-landscape', 'print-portrait', 'print-a6', 'print-a4');
    document.body.classList.add(
      orientation === 'landscape' ? 'print-landscape' : 'print-portrait',
      paperSize === 'A6' ? 'print-a6' : 'print-a4'
    );

    let pageCss = '@page { size: auto; margin: 8mm; }';
    if (paperSize === 'A6') {
      pageCss = '@page { size: 148mm 105mm; margin: 4mm; }';
    } else if (orientation === 'landscape') {
      pageCss = '@page { size: 297mm 210mm; margin: 8mm; }';
    } else {
      pageCss = '@page { size: 210mm 297mm; margin: 8mm 10mm; }';
    }

    let styleEl = document.getElementById('dynamic-print-page-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-print-page-style';
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = pageCss;

    setTimeout(() => {
      window.print();
    }, 150);
  };

  // 4 Tabs config
  const categories = [
    {
      id: 'polima' as LibraryCategory,
      title: 'Simpan Polima',
      subtitle: `Buku Poket (${polimaList.length} / ${STORAGE_LIMITS.polima} Muka Surat A6)`,
      icon: BookOpen,
      count: polimaList.length,
      max: STORAGE_LIMITS.polima,
    },
    {
      id: 'formal' as LibraryCategory,
      title: 'Simpan Laporan',
      subtitle: `Laporan Formal (${formalList.length} / ${STORAGE_LIMITS.formal} Set A4)`,
      icon: FileText,
      count: formalList.length,
      max: STORAGE_LIMITS.formal,
    },
    {
      id: 'police' as LibraryCategory,
      title: 'Simpan Repot',
      subtitle: `Repot Polis (${policeList.length} / ${STORAGE_LIMITS.police} Set A4)`,
      icon: ShieldAlert,
      count: policeList.length,
      max: STORAGE_LIMITS.police,
    },
    {
      id: 'diary' as LibraryCategory,
      title: 'Simpan SD',
      subtitle: `Station Diary (${diaryList.length} / ${STORAGE_LIMITS.diary} Muka Surat A4)`,
      icon: ClipboardList,
      count: diaryList.length,
      max: STORAGE_LIMITS.diary,
    },
  ];

  const normalizedSearch = searchTerm.toLowerCase().trim();

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans select-none">
      {/* Top App Bar */}
      <header className="no-print bg-[#001B3A] text-white border-b-2 border-[#FFD700] px-4 py-3 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToHome}
              type="button"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFD700]" />
              <span>Menu Utama</span>
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wide flex items-center gap-2">
                <span>Perpustakaan & Arkib Dokumen</span>
              </h1>
              <p className="text-[11px] text-gray-300">
                Penyimpanan Rekod Polis Bantuan {settings.agencyName || 'UTeM'}
              </p>
            </div>
          </div>

          {/* Backup / Export Tools (.json offline & checksum integrity) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleGrantFolderAccess}
              type="button"
              title="Beri kebenaran akses folder peranti untuk baca & simpan fail sandaran"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-black text-xs transition-colors shadow-xs cursor-pointer border ${
                folderStatus?.permissionState === 'granted'
                  ? 'bg-emerald-600 text-white border-emerald-400 hover:bg-emerald-700'
                  : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
              }`}
            >
              {folderStatus?.permissionState === 'granted' ? (
                <FolderCheck className="w-3.5 h-3.5 text-[#FFD700] shrink-0" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5 text-[#FFD700] shrink-0" />
              )}
              <span>
                {folderStatus?.permissionState === 'granted' && folderStatus.folderName
                  ? `Folder: ${folderStatus.folderName}`
                  : 'Beri Akses Folder'}
              </span>
            </button>

            <button
              onClick={handleSaveBackupToFolder}
              type="button"
              title="Simpan salinan sandaran .json terus ke folder peranti"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFD700] text-[#001B3A] font-black text-xs hover:bg-[#e6c200] transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Simpan ke Folder</span>
            </button>

            <button
              onClick={handleExportClick}
              type="button"
              title="Muat turun salinan sandaran fail .json ke peranti"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-white font-bold text-xs hover:bg-white/25 transition-colors cursor-pointer border border-white/20"
            >
              <Download className="w-3.5 h-3.5 text-[#FFD700] shrink-0" />
              <span>Muat Turun .json</span>
            </button>

            <label
              title="Import fail sandaran .json daripada peranti"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-white font-bold text-xs hover:bg-white/25 transition-colors cursor-pointer border border-white/20"
            >
              <Upload className="w-3.5 h-3.5 text-[#FFD700] shrink-0" />
              <span>Import dari Peranti</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>

            <input
              ref={fallbackDirInputRef}
              type="file"
              multiple
              {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
              className="hidden"
              onChange={(e) => {
                const selected = Array.from(e.target.files || []) as Array<
                  File & { webkitRelativePath?: string }
                >;
                if (selected.length > 0) {
                  const folderName = (selected[0].webkitRelativePath || '').split('/')[0] || 'Folder Peranti';
                  saveFallbackFolderLabel(folderName);
                  const jsonFiles: FolderJsonFileEntry[] = selected
                    .filter((f) => f.name.toLowerCase().endsWith('.json'))
                    .sort((a, b) => b.lastModified - a.lastModified)
                    .map((f) => ({
                      name: f.name,
                      size: f.size,
                      lastModified: f.lastModified,
                      readText: () => f.text(),
                    }));
                  setFolderFiles(jsonFiles);
                  setShowFolderPanel(true);
                  void refreshFolderInfo();
                  showNotice(
                    `Folder "${folderName}" dibenarkan (${jsonFiles.length} fail sandaran .json ditemui).`
                  );
                }
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </header>

      {/* Annual Print Reminder Banner (1 Januari) */}
      <div className="no-print bg-amber-500 text-black px-4 py-2.5 text-xs sm:text-sm font-bold shadow-xs border-b border-amber-600 flex items-center justify-center gap-2">
        <Calendar className="w-4 h-4 shrink-0 text-[#001B3A]" />
        <span>
          <strong>PERINGATAN 1 JANUARI SETIAP TAHUN:</strong> Sila cetak set rekod ini mengikut tahun sebagai sandaran fizikal (hard copy).
        </span>
      </div>

      {notification && (
        <div
          className={`no-print px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-2 text-white ${
            notification.isError ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification.text}</span>
        </div>
      )}

      {showFolderPanel && folderFiles.length > 0 && (
        <div className="no-print bg-blue-50 border-b border-blue-200 px-4 py-3">
          <div className="max-w-5xl mx-auto space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#001B3A]">
                <FolderCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Fail Sandaran Dalam Folder {folderStatus?.folderName ? `"${folderStatus.folderName}"` : 'Peranti'} ({folderFiles.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowFolderPanel(false)}
                className="text-xs font-bold text-[#001B3A] hover:underline cursor-pointer"
              >
                Tutup Senarai
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
              {folderFiles.map((file) => (
                <div
                  key={`${file.name}-${file.lastModified}`}
                  className="bg-white rounded-lg border border-blue-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#001B3A] truncate">{file.name}</div>
                    <div className="text-[11px] text-gray-500">
                      {new Date(file.lastModified).toLocaleString('ms-MY')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const text = await file.readText();
                      const res = importDataFromJSON(text);
                      if (res.success) {
                        loadData();
                        showNotice(res.message || `Sandaran "${file.name}" berjaya dipulihkan.`);
                      } else {
                        showNotice(res.message || 'Gagal memulihkan fail sandaran.', true);
                      }
                    }}
                    className="px-2.5 py-1 rounded-md bg-[#001B3A] text-[#FFD700] font-bold hover:bg-[#002652] shrink-0 cursor-pointer"
                  >
                    Pulihkan
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 max-w-5xl mx-auto w-full p-3 sm:p-5 ${isPrintPreviewOpen ? 'no-print' : ''}`}>
        {/* 4 Storage Category Tabs */}
        <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSelectedPolima(null);
                  setSelectedFormal(null);
                  setSelectedPolice(null);
                  setSelectedDiary(null);
                }}
                type="button"
                className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#001B3A] text-white border-[#FFD700] shadow-md scale-[1.01]'
                    : 'bg-white text-black border-gray-200 hover:border-[#001B3A]/40 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-[#FFD700]' : 'text-[#001B3A]'}`} />
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-black ${
                      isActive ? 'bg-[#FFD700] text-black' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {cat.count} / {cat.max}
                  </span>
                </div>
                <div className="font-black text-sm tracking-wide">{cat.title}</div>
                <div className={`text-[11px] truncate ${isActive ? 'text-gray-300' : 'text-gray-500'}`}>
                  {cat.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Info Bar */}
        <div className="no-print bg-white p-3 rounded-xl border border-gray-200 shadow-xs mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari mengikut tarikh, tajuk atau catatan..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
            />
          </div>

          <div className="text-[11px] text-gray-500">
            Kitaran FIFO: Data paling lama dipadam secara automatik apabila kuota penuh.
          </div>
        </div>

        {/* =========================================================
            TAB 1: SIMPAN POLIMA (1500 Muka Surat A6)
           ========================================================= */}
        {activeCategory === 'polima' && (
          <div className="space-y-4">
            {selectedPolima ? (
              <div className="space-y-3">
                <div className="no-print flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200">
                  <button
                    onClick={() => setSelectedPolima(null)}
                    type="button"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#001B3A] hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Senarai Simpan Polima</span>
                  </button>
                  <button
                    onClick={() => setIsPrintPreviewOpen(true)}
                    type="button"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFD700] hover:bg-[#e6c200] text-[#001B3A] rounded-lg font-black text-xs shadow-xs cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                </div>

                {/* Polima Document Pages */}
                <div className="space-y-6">
                  {buildPolimaPagesForReader(selectedPolima).map((page, pIdx, arr) => (
                    <div
                      key={`${selectedPolima.id}-p-${page.pageNum}-${pIdx}`}
                      className="overflow-x-auto pb-4 print-wrapper"
                      style={{
                        pageBreakAfter: pIdx < arr.length - 1 ? 'always' : 'auto',
                        breakAfter: pIdx < arr.length - 1 ? 'page' : 'auto',
                      }}
                    >
                      <div
                        className="print-area bg-white text-black mx-auto shadow-md border border-gray-300 relative select-none flex flex-col"
                        style={{
                          width: '100%',
                          maxWidth: '540px',
                          minHeight: '340px',
                          padding: '10px 14px',
                          fontFamily: 'Arial, sans-serif',
                        }}
                      >
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                          <PdrmWatermark customWatermarkUrl={settings.customWatermarkUrl} opacity={0.15} />
                        </div>

                        <div className="relative z-10 flex-1">
                          <div className="no-print flex justify-between items-center text-[11px] font-bold mb-1.5 text-gray-700">
                            <span>BUKU POKET POLIMA · TARIKH: {selectedPolima.tarikh}</span>
                            <span className="bg-gray-100 px-2 py-0.5 rounded">MUKA SURAT #{page.pageNum}</span>
                          </div>

                          <table
                            className="w-full border-collapse border border-black text-black bg-transparent"
                            style={{ border: '1px solid #000', tableLayout: 'fixed', width: '100%' }}
                          >
                            <thead>
                              <tr className="border-b border-black text-[13px] font-black text-center bg-transparent">
                                <th style={{ width: '12%', border: '1px solid #000' }} className="py-1.5 px-1">Bil.</th>
                                <th style={{ width: '20%', border: '1px solid #000' }} className="py-1.5 px-1.5">Masa</th>
                                <th style={{ width: '68%', border: '1px solid #000' }} className="py-1.5 px-2 text-center">Catatan</th>
                              </tr>
                            </thead>
                            <tbody>
                              {page.displayRows.map((row) => (
                                <tr key={row.rowKey} style={{ height: '28px', minHeight: '28px' }} className="border-b border-black text-[13px]">
                                  <td style={{ width: '12%', border: '1px solid #000' }} className="text-center font-bold px-1">{row.bill}</td>
                                  <td style={{ width: '20%', border: '1px solid #000', color: '#800000' }} className="text-center font-black text-[#800000] px-1">{row.masa}</td>
                                  <td
                                    style={{ width: '68%', border: '1px solid #000', wordBreak: 'break-word', overflowWrap: 'break-word' }}
                                    className={`text-left px-2 py-0.5 leading-snug align-middle font-bold text-black ${row.isContinuation ? 'pl-3.5' : ''}`}
                                  >
                                    {row.catatanLine}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="relative z-10 mt-2 pt-0.5 flex items-center justify-between text-black px-2">
                          <div className="w-8"></div>
                          <div className="text-center font-black tracking-widest text-[14px] uppercase">CEPAT DAN BETUL</div>
                          <div className="text-right font-black text-[15px] w-8">{page.pageNum}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Polima List */
              <div className="space-y-2">
                {polimaList.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl text-center text-gray-500 text-xs border border-gray-200">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    Belum ada muka surat Buku Poket Polima disimpan.
                  </div>
                ) : (
                  [...polimaList]
                    .reverse()
                    .filter(
                      (p) =>
                        !normalizedSearch ||
                        (p.tarikh || '').toLowerCase().includes(normalizedSearch) ||
                        p.rows.some((r) => (r.catatan || '').toLowerCase().includes(normalizedSearch)) ||
                        (p.displayRows || []).some((d) => (d.catatanLine || '').toLowerCase().includes(normalizedSearch))
                    )
                    .map((item) => {
                      const previewText =
                        item.rows[0]?.catatan ||
                        item.displayRows?.find((d) => d.catatanLine.trim())?.catatanLine ||
                        'Muka surat kosong';
                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedPolima(item)}
                          className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-[#001B3A] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-blue-100 text-[#001B3A] flex flex-col items-center justify-center font-black text-xs shrink-0">
                              <span>#{item.pageNumber}</span>
                              <span className="text-[9px] font-normal">A6</span>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-black flex items-center gap-2">
                                <span>Muka Surat {item.pageNumber}</span>
                                <span className="text-gray-300">·</span>
                                <span className="text-gray-500">{item.tarikh}</span>
                              </div>
                              <p className="text-[11px] text-gray-600 line-clamp-1 mt-0.5">
                                {previewText}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-gray-400">{item.rows.length} entri</span>
                            <Eye className="w-4 h-4 text-[#001B3A]" />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPolimaList(deleteSavedPolima(item.id));
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="Padam rekod ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 2: SIMPAN LAPORAN FORMAL (300 Set A4)
           ========================================================= */}
        {activeCategory === 'formal' && (
          <div className="space-y-4">
            {selectedFormal ? (
              <div className="space-y-3">
                <div className="no-print flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200">
                  <button
                    onClick={() => setSelectedFormal(null)}
                    type="button"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#001B3A] hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Senarai Simpan Laporan</span>
                  </button>
                  <button
                    onClick={() => setIsPrintPreviewOpen(true)}
                    type="button"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFD700] hover:bg-[#e6c200] text-[#001B3A] rounded-lg font-black text-xs shadow-xs cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                </div>

                <div className="overflow-x-auto pb-4 print-wrapper">
                  <div
                    className="print-area bg-white text-black mx-auto shadow-md border border-gray-300 p-8 select-none"
                    style={{
                      width: '100%',
                      maxWidth: '780px',
                      minHeight: '800px',
                      fontFamily: 'Arial, sans-serif',
                    }}
                  >
                    {selectedFormal.data.manualReportContent ? (
                      <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-black">
                        {selectedFormal.data.manualReportContent}
                      </div>
                    ) : (
                      <>
                        <div className="border-b-2 border-black pb-2 mb-4 flex justify-between items-start">
                          <div>
                            <h2 className="text-base font-black uppercase text-black">
                              {selectedFormal.data.tajuk || 'Laporan Awal Keselamatan'}
                            </h2>
                            <p className="text-xs text-gray-600 mt-1">
                              Tarikh: {selectedFormal.data.tarikh} | Masa: {selectedFormal.data.masa}
                            </p>
                          </div>
                          <div className="text-right text-xs">
                            <span className="font-bold block">Pegawai Bertugas:</span>
                            <span>{selectedFormal.data.namaPembantuKeselamatan}</span>
                          </div>
                        </div>

                        <div className="space-y-4 text-xs leading-relaxed">
                          <div className="bg-gray-50 p-3 rounded border border-gray-200">
                            <span className="font-bold block uppercase text-[#001B3A] mb-1">Maklumat Ringkas:</span>
                            <p className="whitespace-pre-line">{selectedFormal.data.maklumatRingkas}</p>
                          </div>

                          <div>
                            <span className="font-bold block uppercase text-[#001B3A] mb-1">Latar Belakang / Butiran Kejadian:</span>
                            <p className="text-justify leading-relaxed">{selectedFormal.data.latarBelakang || selectedFormal.data.butiranMentah}</p>
                          </div>

                          {selectedFormal.data.pihakTerlibat && (
                            <div>
                              <span className="font-bold block uppercase text-[#001B3A] mb-1">Butiran Pihak Terlibat:</span>
                              <p className="whitespace-pre-line bg-gray-50 p-2.5 rounded border border-gray-200">{selectedFormal.data.pihakTerlibat}</p>
                            </div>
                          )}

                          <div>
                            <span className="font-bold block uppercase text-[#001B3A] mb-1">Tindakan Awal:</span>
                            <p className="text-justify leading-relaxed">{selectedFormal.data.tindakanAwal}</p>
                          </div>

                          <div>
                            <span className="font-bold block uppercase text-[#001B3A] mb-1">Status / Tindakan Susulan:</span>
                            <p className="text-justify leading-relaxed">{selectedFormal.data.statusSusulan}</p>
                          </div>

                          <div className="pt-2">
                            <span className="font-bold block uppercase text-[#001B3A] mb-1">Penutup:</span>
                            <p className="whitespace-pre-line font-medium">{selectedFormal.data.penutup}</p>
                          </div>
                        </div>

                        <div className="mt-8 pt-4 border-t border-gray-300 text-xs flex justify-between">
                          <div>
                            <p className="font-bold">&quot;BERKHIDMAT UNTUK NEGARA&quot;</p>
                            <p className="text-gray-500 text-[10px]">Polis Bantuan {settings.agencyFullName || 'Universiti Teknikal Malaysia Melaka'}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold uppercase">({selectedFormal.data.namaPelapor})</p>
                            <p className="text-gray-600">{selectedFormal.data.pangkat} {selectedFormal.data.noPersonel}</p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Formal List */
              <div className="space-y-2">
                {formalList.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl text-center text-gray-500 text-xs border border-gray-200">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    Belum ada Laporan Formal disimpan.
                  </div>
                ) : (
                  [...formalList]
                    .reverse()
                    .filter(
                      (f) =>
                        !normalizedSearch ||
                        (f.data.tajuk || '').toLowerCase().includes(normalizedSearch) ||
                        (f.data.manualReportContent || '').toLowerCase().includes(normalizedSearch) ||
                        (f.tarikh || '').toLowerCase().includes(normalizedSearch)
                    )
                    .map((item, revIdx, filteredArr) => {
                      const num = filteredArr.length - revIdx;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedFormal(item)}
                          className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-[#001B3A] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex flex-col items-center justify-center font-black text-xs shrink-0">
                              <span>#{num}</span>
                              <span className="text-[9px] font-normal">A4</span>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-black truncate">
                                {item.data.tajuk || item.data.jenisKes || `Laporan Formal #${num}`}
                              </div>
                              <p className="text-[11px] text-gray-500 truncate">
                                Tarikh: {item.tarikh} · Pegawai: {item.data.namaPembantuKeselamatan || '-'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Eye className="w-4 h-4 text-[#001B3A]" />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormalList(deleteSavedFormal(item.id));
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="Padam laporan ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 3: SIMPAN REPOT (300 Set A4)
           ========================================================= */}
        {activeCategory === 'police' && (
          <div className="space-y-4">
            {selectedPolice ? (
              <div className="space-y-3">
                <div className="no-print flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200">
                  <button
                    onClick={() => setSelectedPolice(null)}
                    type="button"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#001B3A] hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Senarai Simpan Repot</span>
                  </button>
                  <button
                    onClick={() => setIsPrintPreviewOpen(true)}
                    type="button"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFD700] hover:bg-[#e6c200] text-[#001B3A] rounded-lg font-black text-xs shadow-xs cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                </div>

                <div className="overflow-x-auto pb-4 print-wrapper">
                  <div
                    className="print-area bg-white text-black mx-auto shadow-md border border-gray-300 p-8 select-none"
                    style={{
                      width: '210mm',
                      minHeight: '297mm',
                      maxWidth: '100%',
                      fontFamily: 'Arial, sans-serif',
                      fontSize: '12.5px',
                      lineHeight: '1.5',
                    }}
                  >
                    <div className="relative flex items-center justify-center mb-8 min-h-[90px]">
                      <div className="absolute left-0 top-0">
                        <ShieldLogo customLogoUrl={settings.customLogoUrl} size="md" />
                      </div>
                      <div className="text-center">
                        <h2 className="text-base font-black text-black uppercase">POLIS DIRAJA MALAYSIA</h2>
                        <h3 className="text-sm font-black text-black uppercase">REPOT POLIS BANTUAN</h3>
                      </div>
                    </div>

                    <div className="mb-6 grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                      <span className="font-bold">Balai</span><span className="font-bold">:</span><span>{selectedPolice.data.balai}</span>
                      <span className="font-bold">Daerah</span><span className="font-bold">:</span><span>{selectedPolice.data.daerah}</span>
                      <span className="font-bold">Kontinjen</span><span className="font-bold">:</span><span>{selectedPolice.data.kontinjen}</span>
                      <span className="font-bold">No Repot</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.noRepot}</span>
                      <span className="font-bold">Tarikh</span><span className="font-bold">:</span><span>{selectedPolice.data.tarikh}</span>
                      <span className="font-bold">Waktu</span><span className="font-bold">:</span><span>{selectedPolice.data.waktu}</span>
                      <span className="font-bold">Bahasa Diterima</span><span className="font-bold">:</span><span>{selectedPolice.data.bahasaDiterima}</span>
                    </div>

                    <div className="mb-6">
                      <h4 className="font-bold text-black mb-1.5 text-[13px]">Butir-butir Penerima Repot</h4>
                      <div className="grid grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6] items-start">
                        <div className="break-words min-w-0">
                          <span className="inline-block w-[90px] font-bold">Nama</span>
                          <span className="inline-block w-[10px] font-bold">:</span>
                          <span className="break-words">{selectedPolice.data.penerimaNama || '---'}</span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] min-w-0">
                          <span className="font-bold">No Personel</span>
                          <span className="font-bold">:</span>
                          <span className="break-words">{selectedPolice.data.penerimaNoPersonel || '---'}</span>
                        </div>
                        <div className="grid grid-cols-[65px_10px_1fr] min-w-0">
                          <span className="font-bold">Pangkat</span>
                          <span className="font-bold">:</span>
                          <span className="break-words">{selectedPolice.data.penerimaPangkat || '---'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-6">
                      <h4 className="font-bold text-black mb-1.5 text-[13px]">Butir-butir Pengadu</h4>
                      <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                        <span className="font-bold">Nama</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.pengaduNama}</span>
                      </div>
                      <div className="grid grid-cols-[1.3fr_1.2fr_1fr] gap-x-2 leading-[1.6]">
                        <div className="grid grid-cols-[135px_14px_1fr]"><span className="font-bold">No. K/P (Baru)</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduNoKp}</span></div>
                        <div className="grid grid-cols-[115px_14px_1fr]"><span className="font-bold">Jantina</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduJantina}</span></div>
                        <div className="grid grid-cols-[80px_14px_1fr]"><span className="font-bold">Umur</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduUmur}</span></div>
                      </div>
                      <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                        <span className="font-bold">Pekerjaan</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduPekerjaan}</span>
                      </div>
                      <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                        <span className="font-bold">Alamat Tinggal</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduAlamatTinggal}</span>
                      </div>
                      <div className="grid grid-cols-[1.3fr_1.2fr_1fr] gap-x-2 leading-[1.6]">
                        <div className="grid grid-cols-[135px_14px_1fr]"><span className="font-bold">No Tel(Bimbit)</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.pengaduNoTelBimbit}</span></div>
                        <div className="grid grid-cols-[80px_14px_1fr] col-span-2"><span className="font-bold">Emel</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduEmel}</span></div>
                      </div>
                    </div>

                    <div className="mt-6 mb-16">
                      <h4 className="font-bold text-black mb-2 text-[13px]">Pengadu Menyatakan :-</h4>
                      <div className="text-justify leading-relaxed whitespace-pre-wrap font-sans text-[12.5px] min-h-[160px]">
                        {selectedPolice.data.keterangan}
                      </div>
                    </div>

                    <div className="pt-8 mt-auto border-t border-gray-300">
                      <p className="font-bold text-[11px] text-black">
                        Nota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Police List */
              <div className="space-y-2">
                {policeList.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl text-center text-gray-500 text-xs border border-gray-200">
                    <ShieldAlert className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    Belum ada Repot Polis disimpan.
                  </div>
                ) : (
                  [...policeList]
                    .reverse()
                    .filter(
                      (p) =>
                        !normalizedSearch ||
                        (p.noRepot || '').toLowerCase().includes(normalizedSearch) ||
                        (p.data.pengaduNama || '').toLowerCase().includes(normalizedSearch) ||
                        (p.data.keterangan || '').toLowerCase().includes(normalizedSearch)
                    )
                    .map((item, revIdx, filteredArr) => {
                      const num = filteredArr.length - revIdx;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedPolice(item)}
                          className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-[#001B3A] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-900 flex flex-col items-center justify-center font-black text-xs shrink-0">
                              <span>#{num}</span>
                              <span className="text-[9px] font-normal">A4</span>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-black truncate">
                                {item.noRepot} · {item.data.pengaduNama || '-'}
                              </div>
                              <p className="text-[11px] text-gray-500 truncate">
                                {item.tarikh} ({item.data.waktu}) · Balai: {item.data.balai}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Eye className="w-4 h-4 text-[#001B3A]" />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPoliceList(deleteSavedPolice(item.id));
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="Padam repot ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 4: SIMPAN SD (1500 Muka Surat A4)
           ========================================================= */}
        {activeCategory === 'diary' && (
          <div className="space-y-4">
            {selectedDiary ? (
              <div className="space-y-3">
                <div className="no-print flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200">
                  <button
                    onClick={() => setSelectedDiary(null)}
                    type="button"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#001B3A] hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Senarai Simpan SD</span>
                  </button>
                  <button
                    onClick={() => setIsPrintPreviewOpen(true)}
                    type="button"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFD700] hover:bg-[#e6c200] text-[#001B3A] rounded-lg font-black text-xs shadow-xs cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                </div>

                <div className="space-y-6">
                  {buildDiaryPagesForReader(selectedDiary).map((page, pIdx, arr) => (
                    <div
                      key={`${selectedDiary.id}-p-${page.pageNum}-${pIdx}`}
                      className="overflow-x-auto pb-4 print-wrapper"
                      style={{
                        pageBreakAfter: pIdx < arr.length - 1 ? 'always' : 'auto',
                        breakAfter: pIdx < arr.length - 1 ? 'page' : 'auto',
                      }}
                    >
                      <div
                        className="print-area bg-white text-black mx-auto shadow-md border border-gray-300 p-6 select-none"
                        style={{
                          width: '100%',
                          minWidth: '920px',
                          maxWidth: '1050px',
                          fontFamily: 'Arial, sans-serif',
                        }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h2 className="text-base font-black tracking-wide text-black uppercase">PERHARIAN BALAI</h2>
                          <div className="text-right text-xs text-black font-bold">
                            <p>PTKPN BHG. A 115</p>
                            <p>(POL. 40) · Muka Surat #{page.pageNum}</p>
                          </div>
                        </div>

                        <table className="w-full border-collapse text-black bg-white text-[12px]" style={{ border: '1px solid #000', tableLayout: 'fixed' }}>
                          <thead>
                            <tr className="font-bold text-center">
                              <th style={{ width: '6%', border: '1px solid #000' }} className="p-1.5">No. Siri</th>
                              <th style={{ width: '10%', border: '1px solid #000' }} className="p-1.5">Tarikh &amp; masa</th>
                              <th style={{ width: '11%', border: '1px solid #000' }} className="p-1.5">Nama &amp; No.</th>
                              <th style={{ width: '11%', border: '1px solid #000' }} className="p-1.5">No. Buku Ruj</th>
                              <th style={{ width: '14%', border: '1px solid #000' }} className="p-1.5">Tajuk</th>
                              <th style={{ width: '48%', border: '1px solid #000' }} className="p-1.5 text-left font-bold">
                                Cttn ringkas berkenaan dgn aktiviti atau kejadian
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {page.displayRows.map((ledgerRow) => (
                              <tr key={ledgerRow.key} style={{ height: '42px', minHeight: '42px' }} className="border-b border-black">
                                <td style={{ width: '6%', border: '1px solid #000' }} className="text-center font-bold align-top pt-2">{ledgerRow.noSiri}</td>
                                <td style={{ width: '10%', border: '1px solid #000', color: '#800000' }} className="text-center font-bold text-[#800000] align-top pt-2">{ledgerRow.tarikhMasa}</td>
                                <td style={{ width: '11%', border: '1px solid #000' }} className="text-center font-medium align-top pt-2">{ledgerRow.namaNo}</td>
                                <td style={{ width: '11%', border: '1px solid #000' }} className="text-center align-top pt-2">{ledgerRow.noBuku}</td>
                                <td style={{ width: '14%', border: '1px solid #000' }} className="text-left font-bold px-1.5 align-top pt-2">{ledgerRow.tajuk}</td>
                                <td
                                  style={{ width: '48%', border: '1px solid #000', wordBreak: 'break-word', overflowWrap: 'break-word' }}
                                  className={`text-left px-2 py-1.5 align-top font-bold text-black ${ledgerRow.isContinuation ? 'pl-5' : ''}`}
                                >
                                  {ledgerRow.catatanLine}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Diary List */
              <div className="space-y-2">
                {diaryList.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl text-center text-gray-500 text-xs border border-gray-200">
                    <ClipboardList className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    Belum ada rekod Buku Station Diary disimpan.
                  </div>
                ) : (
                  [...diaryList]
                    .reverse()
                    .filter(
                      (d) =>
                        !normalizedSearch ||
                        (d.tarikh || '').toLowerCase().includes(normalizedSearch) ||
                        d.rows.some(
                          (r) =>
                            (r.tajuk || '').toLowerCase().includes(normalizedSearch) ||
                            (r.catatan || '').toLowerCase().includes(normalizedSearch)
                        ) ||
                        (d.displayRows || []).some((l) => (l.catatanLine || '').toLowerCase().includes(normalizedSearch))
                    )
                    .map((item) => {
                      const previewTitle =
                        item.rows[0]?.tajuk ||
                        item.displayRows?.find((l) => l.tajuk.trim())?.tajuk ||
                        item.displayRows?.find((l) => l.catatanLine.trim())?.catatanLine ||
                        'Tiada tajuk';
                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedDiary(item)}
                          className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-[#001B3A] shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-900 flex flex-col items-center justify-center font-black text-xs shrink-0">
                              <span>#{item.pageNumber}</span>
                              <span className="text-[9px] font-normal">A4</span>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-black">
                                Muka Surat {item.pageNumber} · {item.tarikh}
                              </div>
                              <p className="text-[11px] text-gray-500 truncate">
                                {previewTitle} ({item.rows.length} entri)
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Eye className="w-4 h-4 text-[#001B3A]" />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDiaryList(deleteSavedStationDiary(item.id));
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="Padam rekod ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* PRINT PREVIEW & UNIVERSAL DOCX DOWNLOAD MODAL */}
      {isPrintPreviewOpen && activeCategory === 'polima' && selectedPolima && (
        <PrintPreviewModal
          isOpen={isPrintPreviewOpen}
          onClose={() => setIsPrintPreviewOpen(false)}
          title={`Buku Poket Polima · Muka Surat #${selectedPolima.pageNumber} (${selectedPolima.tarikh})`}
          paperFormatLabel="A6 Landskap · DOCX"
          onDownloadDocx={async () => {
            const { buildPolimaDocxDocument, exportAndDownloadDocx } = await import('../services/docxService');
            const { doc, filename } = buildPolimaDocxDocument(selectedPolima, settings);
            return exportAndDownloadDocx(doc, filename);
          }}
          onPrintNative={() => handlePrintDocument('landscape', 'A6')}
        >
          <div className="space-y-6">
            {buildPolimaPagesForReader(selectedPolima).map((page, pIdx, arr) => (
              <div
                key={`preview-${selectedPolima.id}-p-${page.pageNum}-${pIdx}`}
                className="overflow-x-auto pb-4 print-wrapper"
                style={{
                  pageBreakAfter: pIdx < arr.length - 1 ? 'always' : 'auto',
                  breakAfter: pIdx < arr.length - 1 ? 'page' : 'auto',
                }}
              >
                <div
                  className="print-area bg-white text-black mx-auto shadow-xl border border-gray-300 relative select-none flex flex-col"
                  style={{
                    width: '100%',
                    maxWidth: '540px',
                    minHeight: '340px',
                    padding: '10px 14px',
                    fontFamily: 'Arial, sans-serif',
                  }}
                >
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                    <PdrmWatermark customWatermarkUrl={settings.customWatermarkUrl} opacity={0.15} />
                  </div>
                  <div className="relative z-10 flex-1">
                    <div className="flex justify-between items-center text-[11px] font-bold mb-1.5 text-gray-700">
                      <span>BUKU POKET POLIMA · TARIKH: {selectedPolima.tarikh}</span>
                      <span className="bg-gray-100 px-2 py-0.5 rounded">MUKA SURAT #{page.pageNum}</span>
                    </div>
                    <table
                      className="w-full border-collapse border border-black text-black bg-transparent"
                      style={{ border: '1px solid #000', tableLayout: 'fixed', width: '100%' }}
                    >
                      <thead>
                        <tr className="border-b border-black text-[13px] font-black text-center bg-transparent">
                          <th style={{ width: '12%', border: '1px solid #000' }} className="py-1.5 px-1">Bil.</th>
                          <th style={{ width: '20%', border: '1px solid #000' }} className="py-1.5 px-1.5">Masa</th>
                          <th style={{ width: '68%', border: '1px solid #000' }} className="py-1.5 px-2 text-center">Catatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {page.displayRows.map((row) => (
                          <tr key={row.rowKey} style={{ height: '28px', minHeight: '28px' }} className="border-b border-black text-[13px]">
                            <td style={{ width: '12%', border: '1px solid #000' }} className="text-center font-bold px-1">{row.bill}</td>
                            <td style={{ width: '20%', border: '1px solid #000', color: '#800000' }} className="text-center font-black text-[#800000] px-1">{row.masa}</td>
                            <td
                              style={{ width: '68%', border: '1px solid #000', wordBreak: 'break-word', overflowWrap: 'break-word' }}
                              className={`text-left px-2 py-0.5 leading-snug align-middle font-bold text-black ${row.isContinuation ? 'pl-3.5' : ''}`}
                            >
                              {row.catatanLine}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="relative z-10 mt-2 pt-0.5 flex items-center justify-between text-black px-2">
                    <div className="w-8"></div>
                    <div className="text-center font-black tracking-widest text-[14px] uppercase">CEPAT DAN BETUL</div>
                    <div className="text-right font-black text-[15px] w-8">{page.pageNum}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </PrintPreviewModal>
      )}

      {isPrintPreviewOpen && activeCategory === 'formal' && selectedFormal && (
        <PrintPreviewModal
          isOpen={isPrintPreviewOpen}
          onClose={() => setIsPrintPreviewOpen(false)}
          title={selectedFormal.data.tajuk || `Laporan Formal (${selectedFormal.tarikh})`}
          paperFormatLabel="A4 Potret · DOCX"
          onDownloadDocx={async () => {
            const { buildFormalDocxDocument, exportAndDownloadDocx } = await import('../services/docxService');
            const { doc, filename } = buildFormalDocxDocument(selectedFormal, settings);
            return exportAndDownloadDocx(doc, filename);
          }}
          onPrintNative={() => handlePrintDocument('portrait', 'A4')}
        >
          <div className="overflow-x-auto pb-4 print-wrapper">
            <div
              className="print-area bg-white text-black mx-auto shadow-xl border border-gray-300 p-8 select-none"
              style={{
                width: '100%',
                maxWidth: '780px',
                minHeight: '800px',
                fontFamily: 'Arial, sans-serif',
              }}
            >
              {selectedFormal.data.manualReportContent ? (
                <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-black">
                  {selectedFormal.data.manualReportContent}
                </div>
              ) : (
                <>
                  <div className="border-b-2 border-black pb-2 mb-4 flex justify-between items-start">
                    <div>
                      <h2 className="text-base font-black uppercase text-black">
                        {selectedFormal.data.tajuk || 'Laporan Awal Keselamatan'}
                      </h2>
                      <p className="text-xs text-gray-600 mt-1">
                        Tarikh: {selectedFormal.data.tarikh} | Masa: {selectedFormal.data.masa}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <span className="font-bold block">Pegawai Bertugas:</span>
                      <span>{selectedFormal.data.namaPembantuKeselamatan}</span>
                    </div>
                  </div>
                  <div className="space-y-4 text-xs leading-relaxed">
                    <div className="bg-gray-50 p-3 rounded border border-gray-200">
                      <span className="font-bold block uppercase text-[#001B3A] mb-1">Maklumat Ringkas:</span>
                      <p className="whitespace-pre-line">{selectedFormal.data.maklumatRingkas}</p>
                    </div>
                    <div>
                      <span className="font-bold block uppercase text-[#001B3A] mb-1">Latar Belakang / Butiran Kejadian:</span>
                      <p className="text-justify leading-relaxed">{selectedFormal.data.latarBelakang || selectedFormal.data.butiranMentah}</p>
                    </div>
                    {selectedFormal.data.pihakTerlibat && (
                      <div>
                        <span className="font-bold block uppercase text-[#001B3A] mb-1">Butiran Pihak Terlibat:</span>
                        <p className="whitespace-pre-line bg-gray-50 p-2.5 rounded border border-gray-200">{selectedFormal.data.pihakTerlibat}</p>
                      </div>
                    )}
                    <div>
                      <span className="font-bold block uppercase text-[#001B3A] mb-1">Tindakan Awal:</span>
                      <p className="text-justify leading-relaxed">{selectedFormal.data.tindakanAwal}</p>
                    </div>
                    <div>
                      <span className="font-bold block uppercase text-[#001B3A] mb-1">Status / Tindakan Susulan:</span>
                      <p className="text-justify leading-relaxed">{selectedFormal.data.statusSusulan}</p>
                    </div>
                    <div className="pt-2">
                      <span className="font-bold block uppercase text-[#001B3A] mb-1">Penutup:</span>
                      <p className="whitespace-pre-line font-medium">{selectedFormal.data.penutup}</p>
                    </div>
                  </div>
                  <div className="mt-8 pt-4 border-t border-gray-300 text-xs flex justify-between">
                    <div>
                      <p className="font-bold">&quot;BERKHIDMAT UNTUK NEGARA&quot;</p>
                      <p className="text-gray-500 text-[10px]">Polis Bantuan {settings.agencyFullName || 'Universiti Teknikal Malaysia Melaka'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold uppercase">({selectedFormal.data.namaPelapor})</p>
                      <p className="text-gray-600">{selectedFormal.data.pangkat} {selectedFormal.data.noPersonel}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </PrintPreviewModal>
      )}

      {isPrintPreviewOpen && activeCategory === 'police' && selectedPolice && (
        <PrintPreviewModal
          isOpen={isPrintPreviewOpen}
          onClose={() => setIsPrintPreviewOpen(false)}
          title={`Repot Polis Bantuan · ${selectedPolice.noRepot} (${selectedPolice.data.pengaduNama || '-'})`}
          paperFormatLabel="A4 Potret · DOCX"
          onDownloadDocx={async () => {
            const { buildPoliceDocxDocument, exportAndDownloadDocx } = await import('../services/docxService');
            const { doc, filename } = buildPoliceDocxDocument(selectedPolice, settings);
            return exportAndDownloadDocx(doc, filename);
          }}
          onPrintNative={() => handlePrintDocument('portrait', 'A4')}
        >
          <div className="overflow-x-auto pb-4 print-wrapper">
            <div
              className="print-area bg-white text-black mx-auto shadow-xl border border-gray-300 p-8 select-none"
              style={{
                width: '210mm',
                minHeight: '297mm',
                maxWidth: '100%',
                fontFamily: 'Arial, sans-serif',
                fontSize: '12.5px',
                lineHeight: '1.5',
              }}
            >
              <div className="relative flex items-center justify-center mb-8 min-h-[90px]">
                <div className="absolute left-0 top-0">
                  <ShieldLogo customLogoUrl={settings.customLogoUrl} size="md" />
                </div>
                <div className="text-center">
                  <h2 className="text-base font-black text-black uppercase">POLIS DIRAJA MALAYSIA</h2>
                  <h3 className="text-sm font-black text-black uppercase">REPOT POLIS BANTUAN</h3>
                </div>
              </div>
              <div className="mb-6 grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                <span className="font-bold">Balai</span><span className="font-bold">:</span><span>{selectedPolice.data.balai}</span>
                <span className="font-bold">Daerah</span><span className="font-bold">:</span><span>{selectedPolice.data.daerah}</span>
                <span className="font-bold">Kontinjen</span><span className="font-bold">:</span><span>{selectedPolice.data.kontinjen}</span>
                <span className="font-bold">No Repot</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.noRepot}</span>
                <span className="font-bold">Tarikh</span><span className="font-bold">:</span><span>{selectedPolice.data.tarikh}</span>
                <span className="font-bold">Waktu</span><span className="font-bold">:</span><span>{selectedPolice.data.waktu}</span>
                <span className="font-bold">Bahasa Diterima</span><span className="font-bold">:</span><span>{selectedPolice.data.bahasaDiterima}</span>
              </div>
              <div className="mb-6">
                <h4 className="font-bold text-black mb-1.5 text-[13px]">Butir-butir Penerima Repot</h4>
                <div className="grid grid-cols-[1.3fr_1.1fr_0.9fr] gap-x-2 leading-[1.6] items-start">
                  <div className="break-words min-w-0">
                    <span className="inline-block w-[90px] font-bold">Nama</span>
                    <span className="inline-block w-[10px] font-bold">:</span>
                    <span className="break-words">{selectedPolice.data.penerimaNama || '---'}</span>
                  </div>
                  <div className="grid grid-cols-[95px_10px_1fr] min-w-0">
                    <span className="font-bold">No Personel</span>
                    <span className="font-bold">:</span>
                    <span className="break-words">{selectedPolice.data.penerimaNoPersonel || '---'}</span>
                  </div>
                  <div className="grid grid-cols-[65px_10px_1fr] min-w-0">
                    <span className="font-bold">Pangkat</span>
                    <span className="font-bold">:</span>
                    <span className="break-words">{selectedPolice.data.penerimaPangkat || '---'}</span>
                  </div>
                </div>
              </div>
              <div className="mb-6">
                <h4 className="font-bold text-black mb-1.5 text-[13px]">Butir-butir Pengadu</h4>
                <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                  <span className="font-bold">Nama</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.pengaduNama}</span>
                </div>
                <div className="grid grid-cols-[1.3fr_1.2fr_1fr] gap-x-2 leading-[1.6]">
                  <div className="grid grid-cols-[135px_14px_1fr]"><span className="font-bold">No. K/P (Baru)</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduNoKp}</span></div>
                  <div className="grid grid-cols-[115px_14px_1fr]"><span className="font-bold">Jantina</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduJantina}</span></div>
                  <div className="grid grid-cols-[80px_14px_1fr]"><span className="font-bold">Umur</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduUmur}</span></div>
                </div>
                <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                  <span className="font-bold">Pekerjaan</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduPekerjaan}</span>
                </div>
                <div className="grid grid-cols-[135px_14px_1fr] leading-[1.6]">
                  <span className="font-bold">Alamat Tinggal</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduAlamatTinggal}</span>
                </div>
                <div className="grid grid-cols-[1.3fr_1.2fr_1fr] gap-x-2 leading-[1.6]">
                  <div className="grid grid-cols-[135px_14px_1fr]"><span className="font-bold">No Tel(Bimbit)</span><span className="font-bold">:</span><span className="font-bold">{selectedPolice.data.pengaduNoTelBimbit}</span></div>
                  <div className="grid grid-cols-[80px_14px_1fr] col-span-2"><span className="font-bold">Emel</span><span className="font-bold">:</span><span>{selectedPolice.data.pengaduEmel}</span></div>
                </div>
              </div>
              <div className="mt-6 mb-16">
                <h4 className="font-bold text-black mb-2 text-[13px]">Pengadu Menyatakan :-</h4>
                <div className="text-justify leading-relaxed whitespace-pre-wrap font-sans text-[12.5px] min-h-[160px]">
                  {selectedPolice.data.keterangan}
                </div>
              </div>
              <div className="pt-8 mt-auto border-t border-gray-300">
                <p className="font-bold text-[11px] text-black">
                  Nota : Repot Polis ini adalah hasil janaan komputer. Tandatangan tidak diperlukan.
                </p>
              </div>
            </div>
          </div>
        </PrintPreviewModal>
      )}

      {isPrintPreviewOpen && activeCategory === 'diary' && selectedDiary && (
        <PrintPreviewModal
          isOpen={isPrintPreviewOpen}
          onClose={() => setIsPrintPreviewOpen(false)}
          title={`Buku Station Diary (POL. 40) · Muka Surat #${selectedDiary.pageNumber} (${selectedDiary.tarikh})`}
          paperFormatLabel="A4 Landskap · DOCX"
          onDownloadDocx={async () => {
            const { buildStationDiaryDocxDocument, exportAndDownloadDocx } = await import('../services/docxService');
            const { doc, filename } = buildStationDiaryDocxDocument(selectedDiary, settings);
            return exportAndDownloadDocx(doc, filename);
          }}
          onPrintNative={() => handlePrintDocument('landscape', 'A4')}
        >
          <div className="space-y-6">
            {buildDiaryPagesForReader(selectedDiary).map((page, pIdx, arr) => (
              <div
                key={`preview-${selectedDiary.id}-p-${page.pageNum}-${pIdx}`}
                className="overflow-x-auto pb-4 print-wrapper"
                style={{
                  pageBreakAfter: pIdx < arr.length - 1 ? 'always' : 'auto',
                  breakAfter: pIdx < arr.length - 1 ? 'page' : 'auto',
                }}
              >
                <div
                  className="print-area bg-white text-black mx-auto shadow-xl border border-gray-300 p-6 select-none"
                  style={{
                    width: '100%',
                    minWidth: '920px',
                    maxWidth: '1050px',
                    fontFamily: 'Arial, sans-serif',
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h2 className="text-base font-black tracking-wide text-black uppercase">PERHARIAN BALAI</h2>
                    <div className="text-right text-xs text-black font-bold">
                      <p>PTKPN BHG. A 115</p>
                      <p>(POL. 40) · Muka Surat #{page.pageNum}</p>
                    </div>
                  </div>
                  <table className="w-full border-collapse text-black bg-white text-[12px]" style={{ border: '1px solid #000', tableLayout: 'fixed' }}>
                    <thead>
                      <tr className="font-bold text-center">
                        <th style={{ width: '6%', border: '1px solid #000' }} className="p-1.5">No. Siri</th>
                        <th style={{ width: '10%', border: '1px solid #000' }} className="p-1.5">Tarikh &amp; masa</th>
                        <th style={{ width: '11%', border: '1px solid #000' }} className="p-1.5">Nama &amp; No.</th>
                        <th style={{ width: '11%', border: '1px solid #000' }} className="p-1.5">No. Buku Ruj</th>
                        <th style={{ width: '14%', border: '1px solid #000' }} className="p-1.5">Tajuk</th>
                        <th style={{ width: '48%', border: '1px solid #000' }} className="p-1.5 text-left font-bold">
                          Cttn ringkas berkenaan dgn aktiviti atau kejadian
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.displayRows.map((ledgerRow) => (
                        <tr key={ledgerRow.key} style={{ height: '42px', minHeight: '42px' }} className="border-b border-black">
                          <td style={{ width: '6%', border: '1px solid #000' }} className="text-center font-bold align-top pt-2">{ledgerRow.noSiri}</td>
                          <td style={{ width: '10%', border: '1px solid #000', color: '#800000' }} className="text-center font-bold text-[#800000] align-top pt-2">{ledgerRow.tarikhMasa}</td>
                          <td style={{ width: '11%', border: '1px solid #000' }} className="text-center font-medium align-top pt-2">{ledgerRow.namaNo}</td>
                          <td style={{ width: '11%', border: '1px solid #000' }} className="text-center align-top pt-2">{ledgerRow.noBuku}</td>
                          <td style={{ width: '14%', border: '1px solid #000' }} className="text-left font-bold px-1.5 align-top pt-2">{ledgerRow.tajuk}</td>
                          <td
                            style={{ width: '48%', border: '1px solid #000', wordBreak: 'break-word', overflowWrap: 'break-word' }}
                            className={`text-left px-2 py-1.5 align-top font-bold text-black ${ledgerRow.isContinuation ? 'pl-5' : ''}`}
                          >
                            {ledgerRow.catatanLine}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </PrintPreviewModal>
      )}
    </div>
  );
};
