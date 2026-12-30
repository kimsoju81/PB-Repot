import { PolimaRow, FormalReportData, PoliceReportData, StationDiaryRow } from './types';

export const KES_OPTIONS = [
  'Penyeludupan / Penyalahgunaan Bahan Terlarang (Dadah/Ketum)',
  'Kecurian Harta Benda / Motosikal / Aset Universiti & Pelajar',
  'Pencerobohan Kawasan Larangan / Asrama / Fakulti (Orang Luar)',
  'Kemalangan Jalan Raya / Kerosakan Fasiliti',
  'Khalwat / Zina / Perlakuan Tidak Sopan',
  'Provokasi / Gaduh Gempar / Rusuhan',
  'Mengganggu Tugas Penjawat Awam / Polis Bantuan',
  'Himpunan Haram / Pelanggaran Disiplin Pelajar',
  'Merosakkan Aset dan Harta Benda (Vandalisme)',
  'Tuduhan Palsu / Pemalsuan Dokumen',
  'Lain-lain Insiden Keselamatan',
];

export const initialPolimaRows: PolimaRow[] = [
  {
    id: '1',
    bill: 1,
    masa: '08:00',
    catatan: 'Mengambil alih tugas Pos Kawalan Pintu Gerbang Utama Kawasan Bertugas. Keadaan lalu lintas terkawal.',
    jumlahJam: '1 Jam',
  },
  {
    id: '2',
    bill: 2,
    masa: '09:00',
    catatan: 'Rondaan bermotor di perkarangan Bangunan Canselori dan Kompleks Dewan Kuliah Pusat (DKP). Tiada pencerobohan dikesan.',
    jumlahJam: '1 Jam',
  },
  {
    id: '3',
    bill: 3,
    masa: '10:00',
    catatan: 'Pemeriksaan pelekat kenderaan staf dan pelawat di laluan masuk Zon A. 3 pelawat didaftarkan pas sementara.',
    jumlahJam: '1 Jam',
  },
  {
    id: '4',
    bill: 4,
    masa: '11:00',
    catatan: 'Rondaan berjalan kaki di kawasan Fakulti Kejuruteraan Elektrik (FKE) & Fakulti Kejuruteraan Mekanikal (FKM).',
    jumlahJam: '1 Jam',
  },
  {
    id: '5',
    bill: 5,
    masa: '12:00',
    catatan: 'Membantu kawalan aliran trafik waktu rehat tengah hari di simpang Cafeteria Bunga Raya.',
    jumlahJam: '1 Jam',
  },
  {
    id: '6',
    bill: 6,
    masa: '13:00',
    catatan: 'Rehat dan solat Zohor secara bergilir bersama rakan setugas Kpl/PB 1042.',
    jumlahJam: '1 Jam',
  },
  {
    id: '7',
    bill: 7,
    masa: '14:00',
    catatan: 'Rondaan kawasan perumahan staf dan Kuarters. Pagar perimeter dalam keadaan baik dan berkunci.',
    jumlahJam: '1 Jam',
  },
  {
    id: '8',
    bill: 8,
    masa: '15:00',
    catatan: 'Pemeriksaan fizikal pintu rintangan api dan kunci makmal penyelidikan FTMK.',
    jumlahJam: '1 Jam',
  },
];

export const initialFormalReport: FormalReportData = {
  namaPembantuKeselamatan: 'Kpl/PB 1042 Mohd Azlan bin Kassim',
  tarikh: '04/06/2026',
  masa: '14:00',
  lokasi: 'Kolej Kediaman Tun Dr Ismail',
  jenisKes: KES_OPTIONS[0],
  butiranMentah:
    'Pelajar Ahmad bin Badri (No Matrik: A220111, Fakulti Sains) dikesan memiliki sebotol cecair disyaki ketum di dalam biliknya semasa pemeriksaan keselamatan rutin. Pelajar beri kerjasama, tiada pergelutan. Bahan dirampas untuk rekod.',
  butiranKenderaan: 'Tiada',
  tajuk: 'Laporan Awal Penyeludupan / Penyalahgunaan Bahan Terlarang (Dadah/Ketum)',
  maklumatRingkas:
    'Tarikh Kejadian: 04/06/2026\nMasa Kejadian: 14:00\nLokasi Kejadian: Kolej Kediaman Tun Dr Ismail\nKlasifikasi Kes: Penyeludupan / Penyalahgunaan Bahan Terlarang (Dadah/Ketum)',
  latarBelakang:
    'Pada 04/06/2026 jam 14:00, sepasukan anggota Polis Bantuan yang menjalankan pemeriksaan keselamatan rutin di Kolej Kediaman Tun Dr Ismail telah mengesan seorang pelajar memiliki sebotol cecair disyaki air ketum di dalam bilik kediamannya.',
  pihakTerlibat: 'Ahmad bin Badri (No. Matrik: A220111, Fakulti Sains)',
  tindakanAwal:
    'Anggota bertugas telah merampas botol cecair disyaki ketum tersebut sebagai barang kes dan mengambil butiran lengkap pelajar. Pelajar memberikan kerjasama sepenuhnya tanpa sebarang pergelutan.',
  statusSusulan:
    'Barang kes disimpan di Balai Polis Bantuan untuk rekod dan laporan lanjut dimajukan kepada Bahagian Hal Ehwal Pelajar (HEP) serta Jawatankuasa Tatatertib.',
  penutup:
    'Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.\n\ns.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan',
  manualReportContent: `PEJABAT KESELAMATAN
POLIS BANTUAN
LAPORAN RASMI POLIS BANTUAN
============================================================
Pegawai / Pembantu Keselamatan Bertugas : Kpl/PB 1042 Mohd Azlan bin Kassim
Tarikh Laporan : 04/06/2026
============================================================

1. TAJUK:
Laporan Awal Penyeludupan / Penyalahgunaan Bahan Terlarang (Dadah/Ketum)

2. MAKLUMAT RINGKAS:
Tarikh Kejadian : 04/06/2026
Masa Kejadian   : 14:00
Lokasi Kejadian : Kolej Kediaman Tun Dr Ismail
Klasifikasi Kes : Penyeludupan / Penyalahgunaan Bahan Terlarang (Dadah/Ketum)

3. LATAR BELAKANG / BUTIRAN KEJADIAN:
Pada 04/06/2026 jam 14:00, sepasukan anggota Polis Bantuan yang menjalankan pemeriksaan keselamatan rutin di Kolej Kediaman Tun Dr Ismail telah mengesan seorang pelajar memiliki sebotol cecair disyaki air ketum di dalam bilik kediamannya.

4. BUTIRAN PIHAK TERLIBAT & KENDERAAN:
Pihak Terlibat    : Ahmad bin Badri (No. Matrik: A220111, Fakulti Sains)
Butiran Kenderaan : Tiada

5. TINDAKAN AWAL:
Anggota bertugas telah merampas botol cecair disyaki ketum tersebut sebagai barang kes dan mengambil butiran lengkap pelajar. Pelajar memberikan kerjasama sepenuhnya tanpa sebarang pergelutan.

6. STATUS / TINDAKAN SUSULAN:
Barang kes disimpan di Balai Polis Bantuan untuk rekod dan laporan lanjut dimajukan kepada Bahagian Hal Ehwal Pelajar (HEP) serta Jawatankuasa Tatatertib.

7. PENUTUP:
Sekian laporan awal ini diangkat untuk makluman dan perhatian YBhg. Datuk / Tuan.

s.k.: Ketua Pegawai Operasi (COO) / Pengarah Pejabat Keselamatan

============================================================
"BERKHIDMAT UNTUK NEGARA"

Disediakan oleh:
(Kpl/PB 1042 Mohd Azlan bin Kassim)
Polis Bantuan`,
  namaPelapor: 'MOHD AZLAN BIN KASSIM',
  pangkat: 'KOPERAL / POLIS BANTUAN',
  noPersonel: 'PB 1042',
};

export const initialPoliceReport: PoliceReportData = {
  balai: 'Balai Polis Bantuan',
  daerah: 'Melaka Tengah',
  kontinjen: 'Melaka',
  noRepot: 'PB/0148/2026',
  tarikh: '04/11/2026',
  waktu: '10:45',
  bahasaDiterima: 'Bahasa Melayu',

  penerimaNama: 'AZLAN BIN KASSIM',
  penerimaNoPersonel: 'PB 1042',
  penerimaPangkat: 'KOPERAL PB',

  jurubahasaNama: '---',
  jurubahasaNoKp: '---',
  jurubahasaNoPolisTentera: '---',
  jurubahasaNoPaspot: '---',
  jurubahasaBahasaAsal: '---',
  jurubahasaAlamat: '---',

  pengaduNama: 'MUHAMMAD HAFIZ BIN ABDULLAH',
  pengaduNoKp: '020415-04-0321',
  pengaduNoPolisTentera: '---',
  pengaduNoPaspot: '---',
  pengaduNoSijilBeranak: '---',
  pengaduJantina: 'LELAKI',
  pengaduTarikhLahir: '15/04/2002',
  pengaduUmur: '24 TAHUN',
  pengaduKeturunan: 'MELAYU',
  pengaduWarganegara: 'WARGANEGARA MALAYSIA',
  pengaduPekerjaan: 'PELAJAR UNIVERSITI (FKE)',
  pengaduAlamatTinggal: 'KOLEJ KEDIAMAN SATRIA, BLOK JEBAT B-3-12, 76100 DURIAN TUNGGAL, MELAKA',
  pengaduAlamatIbuBapa: 'NO. 45, JALAN MERBAU 3, TAMAN SERI MAKMUR, 75450 AYER KEROH, MELAKA',
  pengaduAlamatPejabat: '---',
  pengaduNoTelRumah: '---',
  pengaduNoTelBimbit: '017-6543210',
  pengaduEmel: 'hafiz.abdullah@emel.com',

  keterangan: 'PADA 04/11/2026 KIRA-KIRA JAM 09:30 PAGI, SEMASA SAYA HENDAK KE KELAS DI FAKULTI KEJURUTERAAN ELEKTRIK (FKE), SAYA MENDAPATI SEBUAH MOTOSIKAL MILIK SAYA JENIS YAMAHA Y15ZR NOMBOR PENDAFTARAN MBE 7821 WARNA BIRU YANG DILETAKKAN DI KAWASAN TEMPAT LETAK KENDERAAN KOLEJ KEDIAMAN SATRIA TELAH HILANG DISYAKI DICURI. KALI TERAKHIR SAYA MELIHAT MOTOSIKAL TERSEBUT ADALAH PADA 03/11/2026 JAM LEBIH KURANG 22:00 MALAM DALAM KEADAAN DIKUNCI HANDLE DAN BERKUNCI CAKERA BREK. SAYA TELAH MEMBUAT CARIAN DI SEKITAR KAWASAN KOLEJ TETAPI GAGAL MENEMUINYA. ANGGARAN KERUGIAN ADALAH RM 8,500.00. TUJUAN SAYA MEMBUAT REPOT INI ADALAH UNTUK TINDAKAN PIHAK POLIS BANTUAN, RUJUKAN PIHAK POLIS DIRAJA MALAYSIA (PDRM) DAERAH MELAKA TENGAH DAN TUNTUTAN INSURANS.',
};

export const initialStationDiaryRows: StationDiaryRow[] = [
  {
    id: '1',
    noSiri: '1',
    tarikhMasa: '04/11/2026 07:00',
    namaNo: 'Kpl/PB 1042 Azlan',
    noBuku: 'SD 101/26',
    tajuk: 'SERAH MENYERAH TUGAS SYIF',
    catatan: 'Mengambil alih tugas giliran pagi daripada Kpl/PB 1018 Salleh. Segala peralatan perkhidmatan termasuk gari (2 unit), walkie-talkie (4 unit), lampu suluh (3 unit), dan anak kunci pos kawalan diterima dalam keadaan lengkap dan baik. Anggota kekuatan seramai 6 orang bersedia bertugas.',
  },
  {
    id: '2',
    noSiri: '2',
    tarikhMasa: '04/11/2026 08:15',
    namaNo: 'L/Kpl/PB 1088 Rahmat',
    noBuku: 'SD 102/26',
    tajuk: 'RONDAAN KAMPUS INDUK',
    catatan: 'Keluar membuat rondaan bergerak menggunakan kenderaan peronda PB 02 di sekitar Zon Akademik, Pusat Sukan, dan Asrama Lestari. Keadaan persekitaran tenang, lalu lintas lancar.',
  },
  {
    id: '3',
    noSiri: '3',
    tarikhMasa: '04/11/2026 09:30',
    namaNo: 'Kpl/PB 1042 Azlan',
    noBuku: 'SD 103/26',
    tajuk: 'TERIMA REPOT KEHILANGAN',
    catatan: 'Menerima repot daripada seorang pelajar FKE berhubung kehilangan motosikal di kawasan parkir Kolej Satria. Repot Polis Bantuan No. PB/0148/2026 telah dibuka dan diserahkan kepada Cawangan Siasatan.',
  },
  {
    id: '4',
    noSiri: '4',
    tarikhMasa: '04/11/2026 11:00',
    namaNo: 'L/Kpl/PB 1088 Rahmat',
    noBuku: 'SD 104/26',
    tajuk: 'KAWALAN LALU LINTAS VIP',
    catatan: 'Menjalankan tugas kawalan aliran trafik dan tempat letak kereta sempena lawatan delegasi industri ke Pejabat Timbalan Naib Canselor (Penyelidikan & Inovasi). Program berjalan lancar tanpa halangan.',
  },
  {
    id: '5',
    noSiri: '5',
    tarikhMasa: '04/11/2026 13:30',
    namaNo: 'Kpl/PB 1042 Azlan',
    noBuku: 'SD 105/26',
    tajuk: 'PEMERIKSAAN KESELAMATAN',
    catatan: 'Menjalankan pemeriksaan fizikal ke atas pagar sempadan belakang Kampus Induk menghala ke Lebuh Ayer Keroh. Tiada tanda potongan atau pencerobohan.',
  },
];
