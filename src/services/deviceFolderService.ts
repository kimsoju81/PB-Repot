import { isWebViewOrApkEnvironment } from './docxService';

export type FolderPermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'not-selected'
  | 'unsupported';

export interface DeviceFolderStatus {
  supported: boolean;
  isInIframe: boolean;
  isWebView: boolean;
  folderName: string | null;
  permissionState: FolderPermissionState;
  storagePersisted: boolean | null;
  storageEstimateMB: { used: number; quota: number } | null;
}

export interface FolderJsonFileEntry {
  name: string;
  size: number;
  lastModified: number;
  readText: () => Promise<string>;
}

interface FileSystemWritableLike {
  write: (data: Blob | BufferSource | string) => Promise<void>;
  close: () => Promise<void>;
}

interface FileSystemFileHandleLike {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<FileSystemWritableLike>;
}

interface FileSystemDirectoryHandleLike {
  kind: 'directory';
  name: string;
  queryPermission?: (descriptor?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (descriptor?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileSystemFileHandleLike>;
  values?: () => AsyncIterable<FileSystemFileHandleLike | FileSystemDirectoryHandleLike>;
}

interface PickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
  }) => Promise<FileSystemDirectoryHandleLike>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandleLike>;
  Android?: {
    requestStoragePermission?: () => boolean | void;
    requestFolderPermission?: () => boolean | void;
    openAppSettings?: () => void;
  };
  AndroidInterface?: {
    requestStoragePermission?: () => boolean | void;
    requestFolderPermission?: () => boolean | void;
    openAppSettings?: () => void;
  };
}

const IDB_NAME = 'pbreport_device_folder_db';
const IDB_STORE = 'folder_handles';
const IDB_KEY = 'primary_directory';
const FALLBACK_FOLDER_META_KEY = 'pb_device_folder_label';

function openHandleDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka pangkalan data folder.'));
  });
}

async function storeDirectoryHandle(handle: FileSystemDirectoryHandleLike): Promise<void> {
  const db = await openHandleDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(handle, IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error('Gagal menyimpan rujukan folder.'));
  });
  db.close();
}

async function loadDirectoryHandle(): Promise<FileSystemDirectoryHandleLike | null> {
  try {
    const db = await openHandleDB();
    const handle = await new Promise<FileSystemDirectoryHandleLike | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandleLike) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
}

export async function clearDeviceFolderAccess(): Promise<void> {
  try {
    localStorage.removeItem(FALLBACK_FOLDER_META_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openHandleDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore
  }
}

export function isDirectoryPickerSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as PickerWindow;
  return typeof win.showDirectoryPicker === 'function';
}

export function isSaveFilePickerSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as PickerWindow;
  return typeof win.showSaveFilePicker === 'function';
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function saveFallbackFolderLabel(folderName: string): void {
  try {
    localStorage.setItem(FALLBACK_FOLDER_META_KEY, folderName);
  } catch {
    // ignore
  }
}

export function getFallbackFolderLabel(): string | null {
  try {
    return localStorage.getItem(FALLBACK_FOLDER_META_KEY);
  } catch {
    return null;
  }
}

/**
 * Triggers native Android WebView bridge permission hooks if wrapped in an Android APK.
 */
export function triggerNativeStoragePermissionBridge(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as PickerWindow;
  let triggered = false;
  try {
    if (win.Android?.requestStoragePermission) {
      win.Android.requestStoragePermission();
      triggered = true;
    }
    if (win.Android?.requestFolderPermission) {
      win.Android.requestFolderPermission();
      triggered = true;
    }
    if (win.AndroidInterface?.requestStoragePermission) {
      win.AndroidInterface.requestStoragePermission();
      triggered = true;
    }
    if (win.AndroidInterface?.requestFolderPermission) {
      win.AndroidInterface.requestFolderPermission();
      triggered = true;
    }
  } catch {
    // ignore bridge errors
  }
  return triggered;
}

export async function getDeviceFolderStatus(): Promise<DeviceFolderStatus> {
  const supported = isDirectoryPickerSupported();
  const isInIframe = isEmbeddedIframe();
  const isWebView = isWebViewOrApkEnvironment();

  let storagePersisted: boolean | null = null;
  let storageEstimateMB: { used: number; quota: number } | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.persisted === 'function') {
        storagePersisted = await navigator.storage.persisted();
      }
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number' && typeof est.quota === 'number') {
          storageEstimateMB = {
            used: Math.round((est.usage / (1024 * 1024)) * 10) / 10,
            quota: Math.round(est.quota / (1024 * 1024)),
          };
        }
      }
    } catch {
      // ignore storage estimate errors
    }
  }

  if (!supported) {
    const fallbackLabel = getFallbackFolderLabel();
    return {
      supported: false,
      isInIframe,
      isWebView,
      folderName: fallbackLabel,
      permissionState: fallbackLabel ? 'granted' : 'unsupported',
      storagePersisted,
      storageEstimateMB,
    };
  }

  const handle = await loadDirectoryHandle();
  if (!handle) {
    const fallbackLabel = getFallbackFolderLabel();
    return {
      supported: true,
      isInIframe,
      isWebView,
      folderName: fallbackLabel,
      permissionState: fallbackLabel ? 'granted' : 'not-selected',
      storagePersisted,
      storageEstimateMB,
    };
  }

  let permissionState: FolderPermissionState = 'prompt';
  try {
    if (typeof handle.queryPermission === 'function') {
      permissionState = await handle.queryPermission({ mode: 'readwrite' });
    } else {
      permissionState = 'granted';
    }
  } catch {
    permissionState = 'prompt';
  }

  return {
    supported: true,
    isInIframe,
    isWebView,
    folderName: handle.name,
    permissionState,
    storagePersisted,
    storageEstimateMB,
  };
}

export async function requestPersistentStoragePermission(): Promise<{
  granted: boolean;
  message: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.persist !== 'function') {
    return {
      granted: false,
      message: 'API Storan Kekal (Persistent Storage) tidak disokong oleh pelayar ini.',
    };
  }
  try {
    const already =
      typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted()
        : false;
    if (already) {
      return {
        granted: true,
        message: 'Kebenaran storan kekal peranti sudah aktif. Data tempatan tidak akan dipadam secara automatik.',
      };
    }
    const granted = await navigator.storage.persist();
    return {
      granted,
      message: granted
        ? 'Kebenaran storan kekal peranti berjaya diberikan!'
        : 'Pelayar mengekalkan mod storan standard. Pasang aplikasi ke skrin utama (PWA) untuk meningkatkan keutamaan storan kekal.',
    };
  } catch {
    return {
      granted: false,
      message: 'Gagal memohon kebenaran storan kekal pada peranti ini.',
    };
  }
}

export async function requestDeviceFolderAccess(): Promise<{
  ok: boolean;
  folderName?: string;
  permissionState: FolderPermissionState;
  requiresFallbackPicker?: boolean;
  message: string;
}> {
  triggerNativeStoragePermissionBridge();

  if (typeof window === 'undefined') {
    return {
      ok: false,
      permissionState: 'unsupported',
      message: 'Persekitaran pelayar tidak tersedia.',
    };
  }

  const win = window as PickerWindow;
  if (typeof win.showDirectoryPicker !== 'function') {
    return {
      ok: false,
      permissionState: 'unsupported',
      requiresFallbackPicker: true,
      message:
        'Pelayar/WebView ini tidak menyokong pilihan folder terus (File System Access API). Sila pilih folder melalui pemilih fail sandaran di bawah.',
    };
  }

  try {
    const handle = await win.showDirectoryPicker({
      id: 'pbreport-records',
      mode: 'readwrite',
      startIn: 'documents',
    });

    let perm: 'granted' | 'denied' | 'prompt' = 'granted';
    if (typeof handle.queryPermission === 'function') {
      perm = await handle.queryPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
      perm = await handle.requestPermission({ mode: 'readwrite' });
    }

    if (perm === 'granted') {
      await storeDirectoryHandle(handle);
      saveFallbackFolderLabel(handle.name);
      return {
        ok: true,
        folderName: handle.name,
        permissionState: 'granted',
        message: `Akses baca & tulis ke folder "${handle.name}" berjaya dibenarkan!`,
      };
    }

    return {
      ok: false,
      folderName: handle.name,
      permissionState: perm,
      message: `Kebenaran akses folder "${handle.name}" tidak diluluskan (${perm}). Sila benarkan akses baca/simpan fail.`,
    };
  } catch (err: unknown) {
    const domErr = err as { name?: string; message?: string };
    if (domErr?.name === 'AbortError') {
      return {
        ok: false,
        permissionState: 'not-selected',
        message: 'Pemilihan folder dibatalkan.',
      };
    }
    if (domErr?.name === 'SecurityError') {
      return {
        ok: false,
        permissionState: 'unsupported',
        requiresFallbackPicker: true,
        message:
          'Akses folder terus disekat di dalam tetingkap pratonton terbenam (iframe). Gunakan pemilih folder sandaran atau buka aplikasi dalam tab penuh / PWA.',
      };
    }
    return {
      ok: false,
      permissionState: 'unsupported',
      requiresFallbackPicker: true,
      message: domErr?.message
        ? `Tidak dapat mengakses folder peranti (${domErr.message}). Sila gunakan pemilih folder alternatif.`
        : 'Tidak dapat mengakses folder peranti. Sila gunakan pemilih folder alternatif.',
    };
  }
}

export async function verifyExistingFolderPermission(): Promise<{
  ok: boolean;
  folderName?: string;
  permissionState: FolderPermissionState;
  message: string;
}> {
  const handle = await loadDirectoryHandle();
  if (!handle) {
    return {
      ok: false,
      permissionState: 'not-selected',
      message: 'Tiada folder peranti dipilih lagi. Sila tekan "Beri Akses Folder Peranti".',
    };
  }

  try {
    let perm: 'granted' | 'denied' | 'prompt' = 'granted';
    if (typeof handle.queryPermission === 'function') {
      perm = await handle.queryPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
      perm = await handle.requestPermission({ mode: 'readwrite' });
    }

    if (perm === 'granted') {
      return {
        ok: true,
        folderName: handle.name,
        permissionState: 'granted',
        message: `Akses ke folder "${handle.name}" disahkan aktif.`,
      };
    }
    return {
      ok: false,
      folderName: handle.name,
      permissionState: perm,
      message: `Kebenaran folder "${handle.name}" belum diluluskan (${perm}).`,
    };
  } catch {
    return {
      ok: false,
      folderName: handle.name,
      permissionState: 'denied',
      message: 'Gagal mengesahkan kebenaran folder. Sila pilih folder semula.',
    };
  }
}

export async function saveBlobToPermittedFolder(
  blob: Blob,
  filename: string,
  allowPickerFallback = true
): Promise<{
  ok: boolean;
  folderName?: string;
  usedPicker?: boolean;
  message: string;
}> {
  let handle = await loadDirectoryHandle();

  if (handle) {
    try {
      let perm: 'granted' | 'denied' | 'prompt' = 'granted';
      if (typeof handle.queryPermission === 'function') {
        perm = await handle.queryPermission({ mode: 'readwrite' });
      }
      if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
        perm = await handle.requestPermission({ mode: 'readwrite' });
      }

      if (perm === 'granted') {
        const fileHandle = await handle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        return {
          ok: true,
          folderName: handle.name,
          message: `Fail "${filename}" berjaya disimpan terus ke folder "${handle.name}".`,
        };
      }
    } catch {
      // Fall through to picker if write failed
    }
  }

  if (allowPickerFallback && isDirectoryPickerSupported()) {
    const access = await requestDeviceFolderAccess();
    if (access.ok) {
      handle = await loadDirectoryHandle();
      if (handle) {
        try {
          const fileHandle = await handle.getFileHandle(filename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          return {
            ok: true,
            folderName: handle.name,
            message: `Fail "${filename}" berjaya disimpan terus ke folder "${handle.name}".`,
          };
        } catch {
          // continue to save file picker
        }
      }
    }
  }

  if (allowPickerFallback && isSaveFilePickerSupported()) {
    const win = window as PickerWindow;
    try {
      const ext = filename.toLowerCase().endsWith('.docx') ? '.docx' : '.json';
      const mime =
        ext === '.docx'
          ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          : 'application/json';
      const fileHandle = await win.showSaveFilePicker!({
        suggestedName: filename,
        types: [
          {
            description: ext === '.docx' ? 'Dokumen Word (.docx)' : 'Fail Sandaran PBreport (.json)',
            accept: { [mime]: [ext] },
          },
        ],
      });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return {
        ok: true,
        usedPicker: true,
        message: `Fail "${fileHandle.name || filename}" berjaya disimpan ke folder pilihan anda.`,
      };
    } catch (err: unknown) {
      const domErr = err as { name?: string };
      if (domErr?.name === 'AbortError') {
        return { ok: false, message: 'Simpanan fail dibatalkan.' };
      }
    }
  }

  return {
    ok: false,
    message: 'Akses tulis folder tidak disokong pada mod pelayar ini. Gunakan muat turun standard ke folder Muat Turun (Downloads).',
  };
}

export async function listJsonFilesInPermittedFolder(): Promise<{
  ok: boolean;
  folderName?: string;
  files: FolderJsonFileEntry[];
  message?: string;
}> {
  const handle = await loadDirectoryHandle();
  if (!handle) {
    return {
      ok: false,
      files: [],
      message: 'Tiada folder dipilih lagi.',
    };
  }

  try {
    let perm: 'granted' | 'denied' | 'prompt' = 'granted';
    if (typeof handle.queryPermission === 'function') {
      perm = await handle.queryPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted' && typeof handle.requestPermission === 'function') {
      perm = await handle.requestPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted') {
      return {
        ok: false,
        folderName: handle.name,
        files: [],
        message: `Kebenaran membaca folder "${handle.name}" diperlukan.`,
      };
    }

    const entries: FolderJsonFileEntry[] = [];
    if (typeof handle.values === 'function') {
      for await (const entry of handle.values()) {
        if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.json')) {
          const file = await entry.getFile();
          entries.push({
            name: file.name,
            size: file.size,
            lastModified: file.lastModified,
            readText: () => file.text(),
          });
        }
      }
    }

    entries.sort((a, b) => b.lastModified - a.lastModified);
    return {
      ok: true,
      folderName: handle.name,
      files: entries,
    };
  } catch {
    return {
      ok: false,
      folderName: handle.name,
      files: [],
      message: `Gagal membaca senarai fail dalam folder "${handle.name}".`,
    };
  }
}
