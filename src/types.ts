export interface PolimaRow {
  id: string;
  bill: number;
  masa: string;
  catatan: string;
  jumlahJam: string;
}

export interface FormalReportData {
  namaPembantuKeselamatan: string; // Menggantikan No Rujukan mengikut arahan
  tarikh: string;
  masa: string;
  lokasi: string;
  jenisKes: string;
  butiranMentah: string; // Nota ringkas/mentah yang ditaip oleh pengguna
  butiranKenderaan: string;

  // 7 Seksyen Utama Laporan Formal (Janaan AI / Sistem)
  tajuk: string;
  maklumatRingkas: string;
  latarBelakang: string;
  pihakTerlibat: string;
  tindakanAwal: string;
  statusSusulan: string;
  penutup: string;

  // Manual consolidated edit
  manualReportContent: string;

  // Butiran Pegawai Pelapor
  namaPelapor: string;
  pangkat: string;
  noPersonel: string;
}

export interface PoliceReportData {
  // Maklumat Balai
  balai: string;
  daerah: string;
  kontinjen: string;
  noRepot: string;
  tarikh: string;
  waktu: string;
  bahasaDiterima: string;

  // Penerima Repot
  penerimaNama: string;
  penerimaNoPersonel: string;
  penerimaPangkat: string;

  // Jurubahasa
  jurubahasaNama: string;
  jurubahasaNoKp: string;
  jurubahasaNoPolisTentera: string;
  jurubahasaNoPaspot: string;
  jurubahasaBahasaAsal: string;
  jurubahasaAlamat: string;

  // Pengadu
  pengaduNama: string;
  pengaduNoKp: string;
  pengaduNoPolisTentera: string;
  pengaduNoPaspot: string;
  pengaduNoSijilBeranak: string;
  pengaduJantina: string;
  pengaduTarikhLahir: string;
  pengaduUmur: string;
  pengaduKeturunan: string;
  pengaduWarganegara: string;
  pengaduPekerjaan: string;
  pengaduAlamatTinggal: string;
  pengaduAlamatIbuBapa: string;
  pengaduAlamatPejabat: string;
  pengaduNoTelRumah: string;
  pengaduNoTelBimbit: string;
  pengaduEmel: string;

  // Keterangan Pengadu
  keterangan: string;
}

export interface StationDiaryRow {
  id: string;
  noSiri: string;
  tarikhMasa: string;
  namaNo: string;
  noBuku: string;
  tajuk: string;
  catatan: string;
}

export interface AppRules {
  biometricLogin: boolean;
  passwordLogin: boolean;
  alwaysRunningInBackground: boolean;
}

export interface AppSettings {
  customLogoUrl: string | null;
  customWatermarkUrl: string | null;
  agencyName: string;
  agencyFullName: string;
}

export interface UserProfile {
  nama: string;
  noKp: string;
  noPolis: string;
  noTelefon: string;
  namaAgensi: string;
  namaPenuhAgensi: string;
  noStaf: string;
  negeriBertugas: string;
}

export type ActiveModule = 'home' | 'polima' | 'formal' | 'police' | 'diary' | 'library' | 'perpustakaan';

export type LibraryCategory = 'polima' | 'formal' | 'police' | 'diary';

export interface PolimaRenderLine {
  rowKey: string;
  bill: string;
  masa: string;
  catatanLine: string;
  isContinuation: boolean;
  sourceRowId?: string;
}

export interface DiaryRenderLine {
  key: string;
  noSiri: string;
  tarikhMasa: string;
  namaNo: string;
  noBuku: string;
  tajuk: string;
  catatanLine: string;
  isContinuation: boolean;
  sourceRowId?: string;
}

export interface FormalReportDraft extends FormalReportData {
  draftId: string;
  updatedAt: string;
}

export interface PoliceReportDraft extends PoliceReportData {
  draftId: string;
  updatedAt: string;
}

// Saved Item Types for the 4 Library storage archives
export interface SavedPolimaItem {
  id: string;
  tarikh: string;
  savedAt: string;
  pageNumber: number;
  rows: PolimaRow[];
  displayRows?: PolimaRenderLine[];
}

export interface SavedFormalItem {
  id: string;
  tarikh: string;
  savedAt: string;
  data: FormalReportData;
}

export interface SavedPoliceItem {
  id: string;
  tarikh: string;
  noRepot: string;
  savedAt: string;
  data: PoliceReportData;
}

export interface SavedStationDiaryItem {
  id: string;
  tarikh: string;
  savedAt: string;
  pageNumber: number;
  rows: StationDiaryRow[];
  displayRows?: DiaryRenderLine[];
}

// Storage maximum capacities as specified:
export const STORAGE_LIMITS = {
  polima: 1500, // sehingga 1500 muka surat A6
  formal: 300,  // sehingga 300 set A4
  police: 300,  // sehingga 300 set A4
  diary: 1500,  // sehingga 1500 muka surat A4
} as const;
