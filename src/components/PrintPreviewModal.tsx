import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Printer,
  FileDown,
  ZoomIn,
  ZoomOut,
  Share2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ExternalLink,
  FolderDown,
} from 'lucide-react';
import {
  canShareDocxFiles,
  DocxPreparedResult,
  shareDocxBlob,
} from '../services/docxService';
import { saveBlobToPermittedFolder } from '../services/deviceFolderService';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  paperFormatLabel: string;
  onDownloadDocx: () => Promise<DocxPreparedResult>;
  onPrintNative: () => void;
  children: React.ReactNode;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  paperFormatLabel,
  onDownloadDocx,
  onPrintNative,
  children,
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [isGenerating, setIsGenerating] = useState(false);
  const [preparedDocx, setPreparedDocx] = useState<DocxPreparedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [shareSupported, setShareSupported] = useState(false);
  const fallbackFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    setShareSupported(canShareDocxFiles());
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (preparedDocx?.blobUrl) {
        URL.revokeObjectURL(preparedDocx.blobUrl);
      }
      setPreparedDocx(null);
      setErrorMsg(null);
      setStatusMsg(null);
      setZoom(100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (preparedDocx?.blobUrl) {
        URL.revokeObjectURL(preparedDocx.blobUrl);
      }
    };
  }, [preparedDocx]);

  if (!isOpen) return null;

  const handleDocxClick = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (preparedDocx?.blobUrl) {
        URL.revokeObjectURL(preparedDocx.blobUrl);
      }
      const result = await onDownloadDocx();
      setPreparedDocx(result);
      setStatusMsg(`Fail "${result.filename}" telah berjaya dijana dan dimulakan muat turun.`);
    } catch (err) {
      console.error('Ralat menjana DOCX:', err);
      setErrorMsg('Gagal menjana fail DOCX. Sila cuba lagi atau gunakan pilihan Cetak Terus / PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareDocx = async () => {
    setErrorMsg(null);
    try {
      let target = preparedDocx;
      if (!target) {
        setIsGenerating(true);
        target = await onDownloadDocx();
        setPreparedDocx(target);
        setIsGenerating(false);
      }
      const ok = await shareDocxBlob(target.blob, target.filename);
      if (ok) {
        setStatusMsg(`Fail "${target.filename}" berjaya dikongsi.`);
      }
    } catch {
      setIsGenerating(false);
      setErrorMsg('Perkongsian fail tidak disokong pada pelayar ini.');
    }
  };

  const handleSaveToFolder = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      let target = preparedDocx;
      if (!target) {
        setIsGenerating(true);
        target = await onDownloadDocx();
        setPreparedDocx(target);
        setIsGenerating(false);
      }
      const saved = await saveBlobToPermittedFolder(target.blob, target.filename, true);
      if (saved.ok) {
        setStatusMsg(saved.message);
      } else {
        setErrorMsg(saved.message);
      }
    } catch {
      setIsGenerating(false);
      setErrorMsg('Gagal menyimpan dokumen terus ke folder peranti.');
    }
  };

  const handleDirectFormDownload = () => {
    if (fallbackFormRef.current) {
      fallbackFormRef.current.submit();
    }
  };

  const downloadHref = preparedDocx?.serverDownloadUrl || preparedDocx?.blobUrl || '#';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col print-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Pratonton Cetakan dan Muat Turun DOCX"
    >
      {/* Top Preview Header */}
      <div className="no-print bg-[#001B3A] text-white border-b-2 border-[#FFD700] px-3 sm:px-5 py-3 flex items-center justify-between gap-2 shadow-md shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-black tracking-wide truncate">
              Pratonton Cetakan (Print Preview)
            </h2>
            <span className="text-[11px] font-black bg-[#FFD700] text-[#001B3A] px-2 py-0.5 rounded uppercase shrink-0">
              {paperFormatLabel}
            </span>
          </div>
          <p className="text-xs text-gray-300 truncate mt-0.5">{title}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Zoom Controls */}
          <div className="hidden sm:flex items-center bg-white/10 rounded-lg border border-white/20 overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              className="p-1.5 hover:bg-white/15 text-white cursor-pointer"
              title="Kecilkan paparan"
              aria-label="Kecilkan paparan"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold text-[#FFD700] min-w-[46px] text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(130, z + 10))}
              className="p-1.5 hover:bg-white/15 text-white cursor-pointer"
              title="Besarkan paparan"
              aria-label="Besarkan paparan"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
            aria-label="Tutup Pratonton"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="no-print bg-white border-b border-gray-200 px-3 sm:px-5 py-2.5 shrink-0 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Primary: Download DOCX */}
            <button
              type="button"
              onClick={handleDocxClick}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#001B3A] hover:bg-[#002652] disabled:opacity-60 text-[#FFD700] border-2 border-[#FFD700] font-black text-xs sm:text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>{isGenerating ? 'Menjana DOCX...' : 'Muat Turun DOCX (.docx)'}</span>
            </button>

            {/* Secondary: Direct Print / PDF */}
            <button
              type="button"
              onClick={onPrintNative}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD700] hover:bg-[#e6c200] text-[#001B3A] border-2 border-[#001B3A] font-black text-xs sm:text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Terus / PDF</span>
            </button>

            {/* Save directly into permitted device folder */}
            <button
              type="button"
              onClick={handleSaveToFolder}
              disabled={isGenerating}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 disabled:opacity-60 text-[#001B3A] border-2 border-[#001B3A]/40 font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <FolderDown className="w-4 h-4 text-[#001B3A]" />
              <span>Simpan ke Folder</span>
            </button>

            {/* Optional Share for Mobile/APK/PWA */}
            {shareSupported && (
              <button
                type="button"
                onClick={handleShareDocx}
                disabled={isGenerating}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Kongsi DOCX</span>
              </button>
            )}
          </div>

          {/* Mobile Zoom Compact */}
          <div className="flex sm:hidden items-center gap-1 bg-gray-100 rounded-lg border border-gray-200 px-1 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              className="p-1 text-[#001B3A] cursor-pointer"
              aria-label="Kecilkan"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-gray-700 min-w-[38px] text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(130, z + 10))}
              className="p-1 text-[#001B3A] cursor-pointer"
              aria-label="Besarkan"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status / APK Fallback Banner */}
        {statusMsg && preparedDocx && (
          <div className="max-w-5xl mx-auto mt-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{statusMsg}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={downloadHref}
                download={preparedDocx.filename}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-800 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Muat Turun Semula (.docx)</span>
              </a>
              <button
                type="button"
                onClick={handleDirectFormDownload}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-600 text-emerald-800 font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                title="Kaedah muat turun alternatif untuk WebApp APK / WebView"
              >
                <span>Mod APK / Pelayar</span>
              </button>
              {/* Hidden POST form fallback for strict Android WebView APK DownloadManagers */}
              <form
                ref={fallbackFormRef}
                method="POST"
                action="/api/export-docx-direct"
                className="hidden"
              >
                <input type="hidden" name="filename" value={preparedDocx.filename} />
                <input type="hidden" name="base64" value={preparedDocx.base64} />
              </form>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="max-w-5xl mx-auto mt-2 p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Scrollable Paper Sheet Preview Area */}
      <div className="flex-1 overflow-auto bg-slate-200/95 p-3 sm:p-6 print-preview-scroll">
        <div
          className="print-preview-sheet mx-auto origin-top transition-transform duration-150"
          style={{
            transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
