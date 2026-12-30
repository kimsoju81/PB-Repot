import {
  PolimaRow,
  PolimaRenderLine,
  FormalReportData,
  PoliceReportData,
  StationDiaryRow,
  DiaryRenderLine,
  SavedPolimaItem,
  SavedFormalItem,
  SavedPoliceItem,
  SavedStationDiaryItem,
  STORAGE_LIMITS,
} from '../types';

const KEYS = {
  POLIMA: 'pb_storage_polima',
  FORMAL: 'pb_storage_formal',
  POLICE: 'pb_storage_police',
  DIARY: 'pb_storage_diary',
};

const makeUniqueId = (prefix: string, idx: number): string =>
  `${prefix}_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;

function safeSetStorage<T>(key: string, items: T[]): { savedItems: T[]; trimmedForQuota: boolean } {
  let working = [...items];
  try {
    localStorage.setItem(key, JSON.stringify(working));
    return { savedItems: working, trimmedForQuota: false };
  } catch {
    // Fallback if browser storage quota is exceeded: trim oldest items progressively
    let trimmed = false;
    while (working.length > 1) {
      working.shift();
      trimmed = true;
      try {
        localStorage.setItem(key, JSON.stringify(working));
        return { savedItems: working, trimmedForQuota: trimmed };
      } catch {
        // continue trimming oldest
      }
    }
    return { savedItems: working, trimmedForQuota: trimmed };
  }
}

// ==========================================
// POLIMA (Maksimum 1500 Muka Surat A6)
// ==========================================
export const getSavedPolima = (): SavedPolimaItem[] => {
  try {
    const data = localStorage.getItem(KEYS.POLIMA);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const savePolimaPages = (
  pages: { pageNum: number; displayRows: PolimaRenderLine[]; sourceRows: PolimaRow[] }[],
  tarikh?: string
): { items: SavedPolimaItem[]; savedThisBatch: number; count: number; wasRotated: boolean } => {
  let list = getSavedPolima();
  let wasRotated = false;

  const currentDate =
    tarikh ||
    new Date().toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  const savedAt = new Date().toISOString();

  const createdItems: SavedPolimaItem[] = [];

  pages.forEach((page, idx) => {
    if (list.length >= STORAGE_LIMITS.polima) {
      list.shift();
      wasRotated = true;
    }

    const newItem: SavedPolimaItem = {
      id: makeUniqueId('polima', idx),
      tarikh: currentDate,
      savedAt,
      pageNumber: list.length + 1,
      rows: page.sourceRows.map((r) => ({ ...r })),
      displayRows: page.displayRows.map((d) => ({ ...d })),
    };

    list.push(newItem);
    createdItems.push(newItem);
  });

  const { savedItems, trimmedForQuota } = safeSetStorage(KEYS.POLIMA, list);
  return {
    items: createdItems,
    savedThisBatch: createdItems.length,
    count: savedItems.length,
    wasRotated: wasRotated || trimmedForQuota,
  };
};

export const savePolimaPage = (
  rows: PolimaRow[],
  tarikh?: string
): { item: SavedPolimaItem; count: number; wasRotated: boolean } => {
  const res = savePolimaPages(
    [{ pageNum: 1, displayRows: [], sourceRows: [...rows] }],
    tarikh
  );
  return {
    item: res.items[0],
    count: res.count,
    wasRotated: res.wasRotated,
  };
};

export const deleteSavedPolima = (id: string): SavedPolimaItem[] => {
  const updated = getSavedPolima().filter((item) => item.id !== id);
  safeSetStorage(KEYS.POLIMA, updated);
  return updated;
};

// ==========================================
// LAPORAN FORMAL (Maksimum 300 Set A4)
// ==========================================
export const getSavedFormal = (): SavedFormalItem[] => {
  try {
    const data = localStorage.getItem(KEYS.FORMAL);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveFormalReports = (
  reports: FormalReportData[]
): { items: SavedFormalItem[]; savedThisBatch: number; count: number; wasRotated: boolean } => {
  let list = getSavedFormal();
  let wasRotated = false;
  const savedAt = new Date().toISOString();
  const createdItems: SavedFormalItem[] = [];

  reports.forEach((data, idx) => {
    if (list.length >= STORAGE_LIMITS.formal) {
      list.shift();
      wasRotated = true;
    }

    const newItem: SavedFormalItem = {
      id: makeUniqueId('formal', idx),
      tarikh:
        data.tarikh ||
        new Date().toLocaleDateString('ms-MY', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      savedAt,
      data: { ...data },
    };

    list.push(newItem);
    createdItems.push(newItem);
  });

  const { savedItems, trimmedForQuota } = safeSetStorage(KEYS.FORMAL, list);
  return {
    items: createdItems,
    savedThisBatch: createdItems.length,
    count: savedItems.length,
    wasRotated: wasRotated || trimmedForQuota,
  };
};

export const saveFormalReport = (
  data: FormalReportData
): { item: SavedFormalItem; count: number; wasRotated: boolean } => {
  const res = saveFormalReports([data]);
  return {
    item: res.items[0],
    count: res.count,
    wasRotated: res.wasRotated,
  };
};

export const deleteSavedFormal = (id: string): SavedFormalItem[] => {
  const updated = getSavedFormal().filter((item) => item.id !== id);
  safeSetStorage(KEYS.FORMAL, updated);
  return updated;
};

// ==========================================
// REPOT POLIS (Maksimum 300 Set A4)
// ==========================================
export const getSavedPolice = (): SavedPoliceItem[] => {
  try {
    const data = localStorage.getItem(KEYS.POLICE);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const savePoliceReports = (
  reports: PoliceReportData[]
): { items: SavedPoliceItem[]; savedThisBatch: number; count: number; wasRotated: boolean } => {
  let list = getSavedPolice();
  let wasRotated = false;
  const savedAt = new Date().toISOString();
  const createdItems: SavedPoliceItem[] = [];

  reports.forEach((data, idx) => {
    if (list.length >= STORAGE_LIMITS.police) {
      list.shift();
      wasRotated = true;
    }

    const newItem: SavedPoliceItem = {
      id: makeUniqueId('police', idx),
      tarikh:
        data.tarikh ||
        new Date().toLocaleDateString('ms-MY', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      noRepot: data.noRepot || 'PB/TIADA-NO',
      savedAt,
      data: { ...data },
    };

    list.push(newItem);
    createdItems.push(newItem);
  });

  const { savedItems, trimmedForQuota } = safeSetStorage(KEYS.POLICE, list);
  return {
    items: createdItems,
    savedThisBatch: createdItems.length,
    count: savedItems.length,
    wasRotated: wasRotated || trimmedForQuota,
  };
};

export const savePoliceReport = (
  data: PoliceReportData
): { item: SavedPoliceItem; count: number; wasRotated: boolean } => {
  const res = savePoliceReports([data]);
  return {
    item: res.items[0],
    count: res.count,
    wasRotated: res.wasRotated,
  };
};

export const deleteSavedPolice = (id: string): SavedPoliceItem[] => {
  const updated = getSavedPolice().filter((item) => item.id !== id);
  safeSetStorage(KEYS.POLICE, updated);
  return updated;
};

// ==========================================
// BUKU STATION DIARY (Maksimum 1500 Muka Surat A4)
// ==========================================
export const getSavedStationDiary = (): SavedStationDiaryItem[] => {
  try {
    const data = localStorage.getItem(KEYS.DIARY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveStationDiaryPages = (
  pages: { pageNum: number; displayRows: DiaryRenderLine[]; sourceRows: StationDiaryRow[] }[],
  tarikh?: string
): { items: SavedStationDiaryItem[]; savedThisBatch: number; count: number; wasRotated: boolean } => {
  let list = getSavedStationDiary();
  let wasRotated = false;

  const currentDate =
    tarikh ||
    new Date().toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  const savedAt = new Date().toISOString();
  const createdItems: SavedStationDiaryItem[] = [];

  pages.forEach((page, idx) => {
    if (list.length >= STORAGE_LIMITS.diary) {
      list.shift();
      wasRotated = true;
    }

    const newItem: SavedStationDiaryItem = {
      id: makeUniqueId('diary', idx),
      tarikh: currentDate,
      savedAt,
      pageNumber: list.length + 1,
      rows: page.sourceRows.map((r) => ({ ...r })),
      displayRows: page.displayRows.map((d) => ({ ...d })),
    };

    list.push(newItem);
    createdItems.push(newItem);
  });

  const { savedItems, trimmedForQuota } = safeSetStorage(KEYS.DIARY, list);
  return {
    items: createdItems,
    savedThisBatch: createdItems.length,
    count: savedItems.length,
    wasRotated: wasRotated || trimmedForQuota,
  };
};

export const saveStationDiaryPage = (
  rows: StationDiaryRow[],
  tarikh?: string
): { item: SavedStationDiaryItem; count: number; wasRotated: boolean } => {
  const res = saveStationDiaryPages(
    [{ pageNum: 1, displayRows: [], sourceRows: [...rows] }],
    tarikh
  );
  return {
    item: res.items[0],
    count: res.count,
    wasRotated: res.wasRotated,
  };
};

export const deleteSavedStationDiary = (id: string): SavedStationDiaryItem[] => {
  const updated = getSavedStationDiary().filter((item) => item.id !== id);
  safeSetStorage(KEYS.DIARY, updated);
  return updated;
};

// ==========================================
// EKSPORT / SANDARAN JSON OFFLINE, CHECKSUM & RESTORE
// ==========================================

/**
 * Pure synchronous SHA-256 implementation (works offline & in any browser/WebView context)
 * used to generate and verify integrity checksums for `.json` backup files.
 */
function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${sortedKeys
    .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`)
    .join(',')}}`;
}

export interface BackupPayload {
  appName: string;
  backupDate: string;
  version: string;
  checksumAlgorithm: 'SHA-256';
  checksum: string;
  polima: SavedPolimaItem[];
  formal: SavedFormalItem[];
  police: SavedPoliceItem[];
  diary: SavedStationDiaryItem[];
}

export function computeBackupChecksum(data: {
  appName?: unknown;
  backupDate?: unknown;
  version?: unknown;
  polima?: unknown;
  formal?: unknown;
  police?: unknown;
  diary?: unknown;
}): string {
  const canonicalPayload = canonicalStringify({
    appName: data.appName ?? '',
    backupDate: data.backupDate ?? '',
    version: data.version ?? '',
    polima: Array.isArray(data.polima) ? data.polima : [],
    formal: Array.isArray(data.formal) ? data.formal : [],
    police: Array.isArray(data.police) ? data.police : [],
    diary: Array.isArray(data.diary) ? data.diary : [],
  });
  return sha256Hex(canonicalPayload);
}

function getSafeStoredAgencyName(fallback = ''): string {
  try {
    const storedAgency = localStorage.getItem('pb_agency_name') || '';
    return (storedAgency === 'UTeM' ? '' : storedAgency) || fallback;
  } catch {
    return fallback;
  }
}

export const getAllDataForBackup = (agencyName = ''): BackupPayload => {
  const currentAgency = getSafeStoredAgencyName(agencyName);
  const label = currentAgency ? `Polis Bantuan ${currentAgency}` : 'Polis Bantuan';
  const baseData = {
    appName: `${label} - Sistem Dokumen & Laporan`,
    backupDate: new Date().toISOString(),
    version: '1.3',
    polima: getSavedPolima(),
    formal: getSavedFormal(),
    police: getSavedPolice(),
    diary: getSavedStationDiary(),
  };
  return {
    ...baseData,
    checksumAlgorithm: 'SHA-256',
    checksum: computeBackupChecksum(baseData),
  };
};

export const buildBackupJsonExport = (
  agencyName = '',
  includeTimeInFilename = false
): {
  filename: string;
  jsonStr: string;
  payload: BackupPayload;
  counts: { polima: number; formal: number; police: number; diary: number };
} => {
  const currentAgency = getSafeStoredAgencyName(agencyName);
  const payload = getAllDataForBackup(agencyName);
  const jsonStr = JSON.stringify(payload, null, 2);
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = includeTimeInFilename
    ? `_${now.toTimeString().slice(0, 8).replace(/:/g, '')}`
    : '';
  const suffix = currentAgency ? `_${currentAgency.replace(/\s+/g, '_')}` : '';
  const filename = `Polis_Bantuan${suffix}_Sandaran_${dateStr}${timeStr}.json`;

  return {
    filename,
    jsonStr,
    payload,
    counts: {
      polima: payload.polima.length,
      formal: payload.formal.length,
      police: payload.police.length,
      diary: payload.diary.length,
    },
  };
};

export const exportAllDataAsJSON = (agencyName = '') => {
  const { filename, jsonStr } = buildBackupJsonExport(agencyName, false);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export interface BackupValidationResult {
  valid: boolean;
  message: string;
  checksumStatus: 'verified' | 'legacy' | 'missing' | 'mismatch';
  metadata?: {
    appName: string;
    backupDate: string;
    version: string;
    checksum?: string;
    counts: {
      polima: number;
      formal: number;
      police: number;
      diary: number;
    };
  };
  parsed?: Record<string, unknown>;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

function validateCategoryItems(category: 'polima' | 'formal' | 'police' | 'diary', list: unknown[]): boolean {
  return list.every((item) => {
    if (!isPlainRecord(item)) return false;
    if (category === 'polima' || category === 'diary') {
      return Array.isArray(item.rows) && (typeof item.id === 'string' || typeof item.tarikh === 'string');
    }
    return isPlainRecord(item.data);
  });
}

export const validateBackupJSON = (
  jsonString: string,
  options?: { requireChecksum?: boolean }
): BackupValidationResult => {
  try {
    const parsed: unknown = JSON.parse(jsonString);
    if (!isPlainRecord(parsed)) {
      return {
        valid: false,
        checksumStatus: 'missing',
        message: 'Format fail sandaran tidak sah (bukan objek JSON yang sah).',
      };
    }

    const categories: Array<'polima' | 'formal' | 'police' | 'diary'> = [
      'polima',
      'formal',
      'police',
      'diary',
    ];

    let hasAtLeastOneCategory = false;
    for (const cat of categories) {
      if (parsed[cat] !== undefined) {
        if (!Array.isArray(parsed[cat]) || !validateCategoryItems(cat, parsed[cat] as unknown[])) {
          return {
            valid: false,
            checksumStatus: 'missing',
            message: `Struktur rekod "${cat}" dalam fail sandaran JSON tidak sah atau rosak.`,
          };
        }
        hasAtLeastOneCategory = true;
      }
    }

    if (!hasAtLeastOneCategory) {
      return {
        valid: false,
        checksumStatus: 'missing',
        message: 'Fail JSON tidak mengandungi struktur arkib Polis Bantuan yang sah.',
      };
    }

    const rawChecksum = typeof parsed.checksum === 'string' ? parsed.checksum.trim().toLowerCase() : '';
    const version = typeof parsed.version === 'string' ? parsed.version : '1.2';
    const shouldVerifyChecksum =
      Boolean(options?.requireChecksum) || Boolean(rawChecksum) || version !== '1.2';

    let checksumStatus: 'verified' | 'legacy' | 'missing' | 'mismatch' = 'legacy';

    if (shouldVerifyChecksum) {
      if (!/^[a-f0-9]{64}$/.test(rawChecksum)) {
        return {
          valid: false,
          checksumStatus: 'missing',
          message:
            'Checksum integriti tiada atau tidak sah. Fail sandaran ini tidak dapat disahkan keselamatannya.',
        };
      }

      const expected = computeBackupChecksum({
        appName: parsed.appName,
        backupDate: parsed.backupDate,
        version: parsed.version,
        polima: parsed.polima,
        formal: parsed.formal,
        police: parsed.police,
        diary: parsed.diary,
      });

      if (expected !== rawChecksum) {
        return {
          valid: false,
          checksumStatus: 'mismatch',
          message:
            'Semakan checksum integriti gagal! Kandungan fail sandaran mungkin rosak atau telah diubah suai.',
        };
      }
      checksumStatus = 'verified';
    }

    const polimaCount = Array.isArray(parsed.polima) ? parsed.polima.length : 0;
    const formalCount = Array.isArray(parsed.formal) ? parsed.formal.length : 0;
    const policeCount = Array.isArray(parsed.police) ? parsed.police.length : 0;
    const diaryCount = Array.isArray(parsed.diary) ? parsed.diary.length : 0;

    return {
      valid: true,
      checksumStatus,
      message:
        checksumStatus === 'verified'
          ? 'Struktur JSON & checksum integriti SHA-256 disahkan.'
          : 'Struktur JSON fail sandaran disahkan.',
      metadata: {
        appName: typeof parsed.appName === 'string' ? parsed.appName : 'Polis Bantuan',
        backupDate: typeof parsed.backupDate === 'string' ? parsed.backupDate : '-',
        version,
        checksum: rawChecksum || undefined,
        counts: {
          polima: polimaCount,
          formal: formalCount,
          police: policeCount,
          diary: diaryCount,
        },
      },
      parsed,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    return {
      valid: false,
      checksumStatus: 'missing',
      message: msg ? `Ralat membaca fail JSON: ${msg}` : 'Ralat membaca fail sandaran JSON.',
    };
  }
};

export const importDataFromJSON = (
  jsonString: string,
  options?: { requireChecksum?: boolean }
): { success: boolean; message: string; checksumVerified?: boolean } => {
  const validation = validateBackupJSON(jsonString, options);
  if (!validation.valid || !validation.parsed) {
    return { success: false, message: validation.message };
  }

  const parsed = validation.parsed;

  if (Array.isArray(parsed.polima)) {
    safeSetStorage(KEYS.POLIMA, (parsed.polima as SavedPolimaItem[]).slice(-STORAGE_LIMITS.polima));
  }
  if (Array.isArray(parsed.formal)) {
    safeSetStorage(KEYS.FORMAL, (parsed.formal as SavedFormalItem[]).slice(-STORAGE_LIMITS.formal));
  }
  if (Array.isArray(parsed.police)) {
    safeSetStorage(KEYS.POLICE, (parsed.police as SavedPoliceItem[]).slice(-STORAGE_LIMITS.police));
  }
  if (Array.isArray(parsed.diary)) {
    safeSetStorage(
      KEYS.DIARY,
      (parsed.diary as SavedStationDiaryItem[]).slice(-STORAGE_LIMITS.diary)
    );
  }

  return {
    success: true,
    checksumVerified: validation.checksumStatus === 'verified',
    message:
      validation.checksumStatus === 'verified'
        ? 'Data sandaran berjaya dipulihkan (Struktur JSON & Checksum disahkan)!'
        : 'Data sandaran berjaya dipulihkan sepenuhnya!',
  };
};
