import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  RotateCcw,
  Image as ImageIcon,
  ShieldCheck,
  User,
  FileText,
  Search,
  CheckCircle2,
  Copy,
  Check,
  Building2,
  Sparkles,
  Sliders,
  Fingerprint,
  KeyRound,
  Activity,
  Bell,
  RefreshCw,
  Clock,
  Smartphone,
  FolderOpen,
  FolderCheck,
  HardDrive,
  ShieldAlert,
} from 'lucide-react';
import { AppSettings, UserProfile, AppRules } from '../types';
import { AGENCY_DATABASE, AgencyItem } from '../data/agencyData';
import { PWAInstallButton } from './PWAInstallButton';
import {
  getPWACapabilityStatus,
  requestPushNotificationPermission,
  registerBackgroundSync,
  registerPeriodicSync,
  syncWidgetSummary,
} from '../services/pwaService';
import {
  clearDeviceFolderAccess,
  DeviceFolderStatus,
  getDeviceFolderStatus,
  requestDeviceFolderAccess,
  requestPersistentStoragePermission,
  saveFallbackFolderLabel,
  verifyExistingFolderPermission,
} from '../services/deviceFolderService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  userProfile: UserProfile;
  onUpdateProfile: (newProfile: Partial<UserProfile>) => void;
  appRules?: AppRules;
  onUpdateAppRules?: (newRules: Partial<AppRules>) => void;
  initialTab?: 'profil' | 'logo' | 'rules' | 'terms';
}

const NEGERI_LIST = [
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Perak',
  'Perlis',
  'Pulau Pinang',
  'Sabah',
  'Sarawak',
  'Selangor',
  'Terengganu',
  'Wilayah Persekutuan Kuala Lumpur',
  'Wilayah Persekutuan Labuan',
  'Wilayah Persekutuan Putrajaya',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  userProfile,
  onUpdateProfile,
  appRules,
  onUpdateAppRules,
  initialTab = 'profil',
}) => {
  const [activeTab, setActiveTab] = useState<'profil' | 'logo' | 'rules' | 'terms'>(initialTab);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  // Profile form local state
  const [profileForm, setProfileForm] = useState<UserProfile>(userProfile);
  const [profileSavedToast, setProfileSavedToast] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  // Agency search & autocomplete suggestions
  const [agencySearch, setAgencySearch] = useState('');
  const [isAgencyDropdownOpen, setIsAgencyDropdownOpen] = useState(false);

  // Tab Logo - Agency Name settings state
  const [logoAgencyShort, setLogoAgencyShort] = useState(settings.agencyName || 'UTeM');
  const [logoAgencyFull, setLogoAgencyFull] = useState(
    settings.agencyFullName || 'Universiti Teknikal Malaysia Melaka'
  );
  const [logoAgencySearch, setLogoAgencySearch] = useState('');
  const [isLogoAgencyDropdownOpen, setIsLogoAgencyDropdownOpen] = useState(false);
  const [logoAgencySavedToast, setLogoAgencySavedToast] = useState(false);
  const [pwaFeedback, setPwaFeedback] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getPWACapabilityStatus().notificationPermission
  );
  const [folderStatus, setFolderStatus] = useState<DeviceFolderStatus | null>(null);
  const [folderFeedback, setFolderFeedback] = useState<string | null>(null);
  const fallbackFolderInputRef = useRef<HTMLInputElement>(null);

  const refreshFolderStatus = React.useCallback(async () => {
    const status = await getDeviceFolderStatus();
    setFolderStatus(status);
  }, []);

  // Sync when userProfile or settings prop updates or modal opens
  React.useEffect(() => {
    setProfileForm(userProfile);
  }, [userProfile]);

  React.useEffect(() => {
    setLogoAgencyShort(settings.agencyName || 'UTeM');
    setLogoAgencyFull(settings.agencyFullName || 'Universiti Teknikal Malaysia Melaka');
  }, [settings.agencyName, settings.agencyFullName, isOpen]);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      void refreshFolderStatus();
    }
  }, [isOpen, refreshFolderStatus]);

  if (!isOpen) return null;

  // Filtered agencies based on search
  const filteredAgencies = agencySearch.trim()
    ? AGENCY_DATABASE.filter(
        (a) =>
          a.fullName.toLowerCase().includes(agencySearch.toLowerCase()) ||
          a.shortName.toLowerCase().includes(agencySearch.toLowerCase()) ||
          a.category.toLowerCase().includes(agencySearch.toLowerCase())
      ).slice(0, 8)
    : [];

  const handleSelectAgency = (agency: AgencyItem) => {
    setProfileForm((prev) => ({
      ...prev,
      namaAgensi: agency.shortName,
      namaPenuhAgensi: agency.fullName,
    }));
    onUpdateSettings({
      agencyName: agency.shortName,
      agencyFullName: agency.fullName,
    });
    setAgencySearch('');
    setIsAgencyDropdownOpen(false);
  };

  const filteredLogoAgencies = logoAgencySearch.trim()
    ? AGENCY_DATABASE.filter(
        (a) =>
          a.fullName.toLowerCase().includes(logoAgencySearch.toLowerCase()) ||
          a.shortName.toLowerCase().includes(logoAgencySearch.toLowerCase()) ||
          a.category.toLowerCase().includes(logoAgencySearch.toLowerCase())
      ).slice(0, 8)
    : [];

  const handleSelectAgencyInLogoTab = (agency: AgencyItem) => {
    setLogoAgencyShort(agency.shortName);
    setLogoAgencyFull(agency.fullName);
    setLogoAgencySearch('');
    setIsLogoAgencyDropdownOpen(false);
  };

  const handleSaveAgencyFromLogoTab = () => {
    const shortName = logoAgencyShort.trim() || 'UTeM';
    const fullName = logoAgencyFull.trim() || 'Universiti Teknikal Malaysia Melaka';
    onUpdateSettings({
      agencyName: shortName,
      agencyFullName: fullName,
    });
    try {
      localStorage.setItem('pb_agency_name', shortName);
      localStorage.setItem('pb_agency_fullname', fullName);
    } catch (e) {
      console.warn('Storage error', e);
    }
    onUpdateProfile({
      namaAgensi: shortName,
      namaPenuhAgensi: fullName,
    });
    setLogoAgencySavedToast(true);
    setTimeout(() => setLogoAgencySavedToast(false), 3000);
  };

  const handleResetAgencyToDefault = () => {
    setLogoAgencyShort('UTeM');
    setLogoAgencyFull('Universiti Teknikal Malaysia Melaka');
    onUpdateSettings({
      agencyName: 'UTeM',
      agencyFullName: 'Universiti Teknikal Malaysia Melaka',
    });
    try {
      localStorage.setItem('pb_agency_name', 'UTeM');
      localStorage.setItem('pb_agency_fullname', 'Universiti Teknikal Malaysia Melaka');
    } catch (e) {
      console.warn('Storage error', e);
    }
    onUpdateProfile({
      namaAgensi: 'UTeM',
      namaPenuhAgensi: 'Universiti Teknikal Malaysia Melaka',
    });
    setLogoAgencySavedToast(true);
    setTimeout(() => setLogoAgencySavedToast(false), 3000);
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(profileForm);
    if (profileForm.namaAgensi) {
      onUpdateSettings({
        agencyName: profileForm.namaAgensi,
        agencyFullName: profileForm.namaPenuhAgensi || profileForm.namaAgensi,
      });
    }
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      onUpdateSettings({ customLogoUrl: result });
      try {
        localStorage.setItem('pb_utem_logo', result);
      } catch (err) {
        console.error('Storage quota exceeded', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleWatermarkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      onUpdateSettings({ customWatermarkUrl: result });
      try {
        localStorage.setItem('pb_utem_watermark', result);
      } catch (err) {
        console.error('Storage quota exceeded', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetDefaults = () => {
    onUpdateSettings({
      customLogoUrl: null,
      customWatermarkUrl: null,
      agencyName: 'UTeM',
      agencyFullName: 'Universiti Teknikal Malaysia Melaka',
    });
    localStorage.removeItem('pb_utem_logo');
    localStorage.removeItem('pb_utem_watermark');
    localStorage.removeItem('pb_agency_name');
    localStorage.removeItem('pb_agency_fullname');
  };

  const handleCopyBankAccount = async () => {
    try {
      await navigator.clipboard.writeText('12050055977725');
      setCopiedBank(true);
      setTimeout(() => setCopiedBank(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg border-2 border-[#001B3A] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-fadeIn">
        {/* Modal Header */}
        <div className="bg-[#001B3A] text-white p-4 flex items-center justify-between border-b-2 border-[#FFD700]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#FFD700]" />
            <div>
              <h2 className="text-base font-black tracking-wide">Tetapan Sistem & Profil</h2>
              <p className="text-xs text-gray-300">
                Polis Bantuan {settings.agencyName || 'UTeM'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tab Navigation Header: Profil, Logo, Aturan, T&C */}
        <div className="grid grid-cols-4 border-b border-gray-200 bg-gray-50 text-[11px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('profil')}
            className={`py-3 px-1 sm:px-2 flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'profil'
                ? 'border-[#001B3A] text-[#001B3A] bg-white font-black'
                : 'border-transparent text-gray-600 hover:text-black'
            }`}
          >
            <User className="w-3.5 h-3.5 text-[#001B3A] shrink-0" />
            <span className="truncate">Profil</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logo')}
            className={`py-3 px-1 sm:px-2 flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'logo'
                ? 'border-[#001B3A] text-[#001B3A] bg-white font-black'
                : 'border-transparent text-gray-600 hover:text-black'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#001B3A] shrink-0" />
            <span className="truncate">Logo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`py-3 px-1 sm:px-2 flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'rules'
                ? 'border-[#001B3A] text-[#001B3A] bg-white font-black'
                : 'border-transparent text-gray-600 hover:text-black'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-[#001B3A] shrink-0" />
            <span className="truncate">Aturan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`py-3 px-1 sm:px-2 flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'terms'
                ? 'border-[#001B3A] text-[#001B3A] bg-white font-black'
                : 'border-transparent text-gray-600 hover:text-black'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-[#001B3A] shrink-0" />
            <span className="truncate">T&C</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-black flex-1">
          {/* =========================================================
              TAB 1: PROFIL PERIBADI ANGGOTA
             ========================================================= */}
          {activeTab === 'profil' && (
            <div className="space-y-4">
              {/* Personal Profile Form */}
              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <div className="flex items-center justify-between border-b pb-1">
                  <h3 className="font-black text-sm text-[#001B3A] uppercase tracking-wide">
                    Profil Peribadi Anggota
                  </h3>
                  <span className="text-[11px] text-gray-500">Isian automatik dalam dokumen</span>
                </div>

                {profileSavedToast && (
                  <div className="p-3 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-[#FFD700]" />
                    <span>Profil berjaya disimpan ke peranti anda!</span>
                  </div>
                )}

                {/* Nama Penuh */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nama Penuh Anggota
                  </label>
                  <input
                    type="text"
                    name="nama"
                    value={profileForm.nama}
                    onChange={handleProfileChange}
                    placeholder="MOHD AZLAN BIN KASSIM"
                    className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* No Kad Pengenalan */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      No. Kad Pengenalan
                    </label>
                    <input
                      type="text"
                      name="noKp"
                      value={profileForm.noKp}
                      onChange={handleProfileChange}
                      placeholder="900101-04-1234"
                      className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  {/* Nombor Polis / Personel */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nombor Polis (No Personel)
                    </label>
                    <input
                      type="text"
                      name="noPolis"
                      value={profileForm.noPolis}
                      onChange={handleProfileChange}
                      placeholder="PB 1042"
                      className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Nombor Telefon */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nombor Telefon
                    </label>
                    <input
                      type="tel"
                      name="noTelefon"
                      value={profileForm.noTelefon}
                      onChange={handleProfileChange}
                      placeholder="012-3456789"
                      className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>

                  {/* Nombor Staf */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nombor Staf (Jika ada)
                    </label>
                    <input
                      type="text"
                      name="noStaf"
                      value={profileForm.noStaf}
                      onChange={handleProfileChange}
                      placeholder="STF-4482"
                      className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                    />
                  </div>
                </div>

                {/* Nama Agensi (With Autocomplete Suggestions) */}
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nama Agensi (Ringkas / Akronim)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="namaAgensi"
                      value={profileForm.namaAgensi}
                      onChange={(e) => {
                        handleProfileChange(e);
                        setAgencySearch(e.target.value);
                        setIsAgencyDropdownOpen(true);
                      }}
                      onFocus={() => setIsAgencyDropdownOpen(true)}
                      placeholder="UTeM / UiTM / DBKL / PETRONAS"
                      className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                    />
                    <Building2 className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
                  </div>

                  {/* Autocomplete Suggestions Dropdown */}
                  {isAgencyDropdownOpen && filteredAgencies.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border-2 border-[#001B3A] rounded-xl shadow-xl z-50 max-h-52 overflow-y-auto p-1 space-y-1 animate-fadeIn">
                      <div className="text-[10px] font-bold text-gray-500 px-2 py-1 bg-gray-50 border-b">
                        Cadangan Agensi Polis Bantuan (Klik untuk pilih):
                      </div>
                      {filteredAgencies.map((agency) => (
                        <div
                          key={agency.id}
                          onClick={() => handleSelectAgency(agency)}
                          className="px-2.5 py-1.5 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors text-left"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-xs text-[#001B3A]">
                              {agency.shortName}
                            </span>
                            <span className="text-[10px] text-gray-500 truncate max-w-[140px]">
                              {agency.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-700 truncate">{agency.fullName}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Nama Penuh Agensi */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nama Penuh Agensi
                  </label>
                  <input
                    type="text"
                    name="namaPenuhAgensi"
                    value={profileForm.namaPenuhAgensi}
                    onChange={handleProfileChange}
                    placeholder="Universiti Teknikal Malaysia Melaka"
                    className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Digunakan untuk menggantikan maksud penuh agensi dalam semua dokumen rasmi.
                  </p>
                </div>

                {/* Negeri Bertugas */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Negeri Bertugas
                  </label>
                  <select
                    name="negeriBertugas"
                    value={profileForm.negeriBertugas}
                    onChange={handleProfileChange}
                    className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A] bg-white"
                  >
                    {NEGERI_LIST.map((negeri) => (
                      <option key={negeri} value={negeri}>
                        {negeri}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-[#001B3A] hover:bg-[#002652] active:bg-[#00142b] text-white font-black text-sm border-2 border-[#FFD700] shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4 text-[#FFD700]" />
                    <span>Simpan Profil Peribadi</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* =========================================================
              TAB 2: LOGO & WATERMARK (1. Agensi, 2. Logo Perisai, 3. Watermark)
             ========================================================= */}
          {activeTab === 'logo' && (
            <div className="space-y-4">
              {/* Section 1: Nama Penuh Agensi & Nama Singkatan Agensi */}
              <div className="border-2 border-[#001B3A] rounded-xl p-4 bg-gradient-to-b from-blue-50/50 to-white shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-[#001B3A]" />
                    <div>
                      <h4 className="font-black text-sm text-[#001B3A]">
                        1. Nama Penuh Agensi &amp; Nama Singkatan Agensi
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        Menukar semua keyword &quot;UTeM&quot; &amp; &quot;Universiti Teknikal Malaysia Melaka&quot;
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#001B3A] text-[#FFD700] font-black border border-[#FFD700] shrink-0">
                    {settings.agencyName || 'UTeM'}
                  </span>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  Semua borang, tajuk dokumen rasmi, lejer Station Diary, Buku Polima, dan eksport teks akan menggunakan agensi yang anda tetapkan di sini.
                </p>

                {/* Toast Notification */}
                {logoAgencySavedToast && (
                  <div className="p-2.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-[#FFD700] shrink-0" />
                    <span>Nama Agensi berjaya dikemaskini ke seluruh aplikasi!</span>
                  </div>
                )}

                {/* Input 1: Nama Singkatan Agensi dengan Autocomplete / Suggestion */}
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nama Singkatan Agensi <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={logoAgencyShort}
                      onChange={(e) => {
                        setLogoAgencyShort(e.target.value);
                        setLogoAgencySearch(e.target.value);
                        setIsLogoAgencyDropdownOpen(true);
                      }}
                      onFocus={() => {
                        setLogoAgencySearch(logoAgencyShort);
                        setIsLogoAgencyDropdownOpen(true);
                      }}
                      placeholder="Contoh: UTeM / TNB / PETRONAS / FELDA / DBKL"
                      className="w-full px-3 py-2 pr-9 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A] uppercase font-bold"
                    />
                    <Search className="w-4 h-4 text-gray-400 absolute right-3 top-3 pointer-events-none" />
                  </div>

                  {/* Autocomplete Dropdown */}
                  {isLogoAgencyDropdownOpen && filteredLogoAgencies.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white border-2 border-[#001B3A] rounded-xl shadow-xl divide-y divide-gray-100">
                      <div className="p-2 bg-gray-50 text-[11px] font-bold text-gray-500 flex items-center justify-between">
                        <span>Pilih Dari Senarai Cadangan Rasmi:</span>
                        <button
                          type="button"
                          onClick={() => setIsLogoAgencyDropdownOpen(false)}
                          className="text-red-600 hover:underline text-[10px]"
                        >
                          Tutup
                        </button>
                      </div>
                      {filteredLogoAgencies.map((agency) => (
                        <div
                          key={agency.id}
                          onClick={() => handleSelectAgencyInLogoTab(agency)}
                          className="p-2.5 hover:bg-blue-50 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-xs text-[#001B3A]">
                              {agency.shortName}
                            </span>
                            <span className="text-[10px] text-gray-500 truncate max-w-[140px]">
                              {agency.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-700 truncate">{agency.fullName}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Input 2: Nama Penuh Agensi */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nama Penuh Agensi <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={logoAgencyFull}
                    onChange={(e) => setLogoAgencyFull(e.target.value)}
                    placeholder="Contoh: Universiti Teknikal Malaysia Melaka"
                    className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#001B3A]"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Digunakan untuk menggantikan maksud penuh agensi dalam kepala surat dan dokumen rasmi.
                  </p>
                </div>

                {/* Preview Box */}
                <div className="p-2.5 rounded-lg bg-gray-100 border border-gray-200 text-xs">
                  <span className="font-bold text-gray-500 text-[10px] uppercase block mb-0.5">
                    Paparan Rasmi Agensi:
                  </span>
                  <p className="font-bold text-[#001B3A]">
                    Polis Bantuan {logoAgencyShort || 'UTeM'}
                  </p>
                  <p className="text-[11px] text-gray-600 truncate">
                    {logoAgencyFull || 'Universiti Teknikal Malaysia Melaka'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveAgencyFromLogoTab}
                    className="flex-1 py-2.5 px-3 rounded-lg bg-[#001B3A] hover:bg-[#002652] active:bg-[#00142b] text-white font-bold text-xs border border-[#FFD700] shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-[#FFD700]" />
                    <span>Simpan &amp; Terapkan Agensi</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetAgencyToDefault}
                    className="py-2.5 px-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs border border-gray-300 flex items-center justify-center gap-1 cursor-pointer"
                    title="Kembalikan ke UTeM lalai"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-gray-600" />
                    <span>Lalai UTeM</span>
                  </button>
                </div>
              </div>

              {/* Section 2: Logo Rasmi Polis Bantuan */}
              <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-[#001B3A]">
                    2. Logo Perisai Polis Bantuan
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-semibold">
                    {settings.customLogoUrl ? 'Imej Tersuai' : 'Vektor Lalai'}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-3">
                  Dipaparkan di Kad Dashboard Halaman Utama, dan dokumen rasmi.
                </p>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 border-2 border-[#001B3A]/40 rounded-lg bg-white flex items-center justify-center overflow-hidden p-1 shrink-0 shadow-xs">
                    <img
                      src={
                        settings.customLogoUrl ||
                        '/assets/aistudio/Crest_of_the_UTeM_Auxiliary_Police_233baca3.png'
                      }
                      alt="Logo Rasmi Polis Bantuan"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={logoInputRef}
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#001B3A] text-white text-xs font-bold hover:bg-[#002652] active:bg-[#00142b] border border-[#FFD700] cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-[#FFD700]" />
                      <span>Pilih Dari Galeri Telefon</span>
                    </button>

                    {settings.customLogoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ customLogoUrl: null });
                          localStorage.removeItem('pb_utem_logo');
                        }}
                        className="w-full py-1 text-[11px] text-red-600 hover:underline text-center cursor-pointer"
                      >
                        Gunakan Vektor Lalai Semula
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Watermark Logo PDRM */}
              <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-[#001B3A]">3. Watermark Logo PDRM</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                    {settings.customWatermarkUrl ? 'Imej Tersuai' : 'Vektor Lalai (0.15)'}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-3">
                  Dipaparkan sebagai latar belakang lutsinar di tengah jadual Buku Poket Polima.
                </p>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 border-2 border-dashed border-[#001B3A]/40 rounded-lg bg-white flex items-center justify-center overflow-hidden p-1 shrink-0">
                    {settings.customWatermarkUrl ? (
                      <img
                        src={settings.customWatermarkUrl}
                        alt="Watermark Semasa"
                        className="max-h-full max-w-full object-contain opacity-50"
                      />
                    ) : (
                      <div className="text-center text-[10px] text-gray-500 font-bold">
                        <ImageIcon className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                        Lambang PDRM
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={watermarkInputRef}
                      accept="image/*"
                      onChange={handleWatermarkUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => watermarkInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#001B3A] text-white text-xs font-bold hover:bg-[#002652] active:bg-[#00142b] border border-[#FFD700] cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-[#FFD700]" />
                      <span>Pilih Dari Galeri Telefon</span>
                    </button>

                    {settings.customWatermarkUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ customWatermarkUrl: null });
                          localStorage.removeItem('pb_utem_watermark');
                        }}
                        className="w-full py-1 text-[11px] text-red-600 hover:underline text-center cursor-pointer"
                      >
                        Gunakan Watermark Lalai Semula
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 3: ATURAN SISTEM & KESELAMATAN
             ========================================================= */}
          {activeTab === 'rules' && (
            <div className="space-y-4 text-xs leading-relaxed text-gray-800 animate-fadeIn">
              <div className="border-b pb-2">
                <h3 className="font-black text-sm text-[#001B3A] uppercase tracking-wide flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-[#001B3A]" />
                  <span>ATURAN KESELAMATAN &amp; SISTEM</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Tetapan keselamatan peranti, pengesahan akses dan operasi latar belakang.
                </p>
              </div>

              {/* Toast Makluman Aturan */}
              {profileSavedToast && (
                <div className="p-2.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-[#FFD700]" />
                  <span>Aturan berjaya dikemaskini dan disimpan.</span>
                </div>
              )}

              <div className="space-y-3">
                {/* 1. Biometric Login */}
                <div className="p-3.5 bg-white rounded-xl border border-gray-200 shadow-2xs hover:border-[#001B3A]/30 transition-all">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${appRules?.biometricLogin ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                        <Fingerprint className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#001B3A] text-xs uppercase flex items-center gap-1.5">
                          <span>Enable/Disable Biometric Login</span>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            appRules?.biometricLogin ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                          }`}>
                            {appRules?.biometricLogin ? 'AKTIF' : 'TIDAK AKTIF'}
                          </span>
                        </h4>
                        <p className="text-gray-600 text-[11px] mt-0.5 leading-normal">
                          Pengesahan biometrik cap jari atau pengecaman wajah (Face ID / WebAuthn) untuk keselamatan pantas semasa membuka aplikasi PBreport.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateAppRules && onUpdateAppRules({ biometricLogin: !appRules?.biometricLogin })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                        appRules?.biometricLogin ? 'bg-emerald-600' : 'bg-gray-300'
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                          appRules?.biometricLogin ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 2. Password Login */}
                <div className="p-3.5 bg-white rounded-xl border border-gray-200 shadow-2xs hover:border-[#001B3A]/30 transition-all">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${appRules?.passwordLogin ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#001B3A] text-xs uppercase flex items-center gap-1.5">
                          <span>Enable/Disable Password Login</span>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            appRules?.passwordLogin ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                          }`}>
                            {appRules?.passwordLogin ? 'AKTIF' : 'TIDAK AKTIF'}
                          </span>
                        </h4>
                        <p className="text-gray-600 text-[11px] mt-0.5 leading-normal">
                          Wajibkan pengesahan kata laluan atau PIN keselamatan individu sebelum membenarkan akses ke dokumen dan modul pelaporan.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateAppRules && onUpdateAppRules({ passwordLogin: !appRules?.passwordLogin })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                        appRules?.passwordLogin ? 'bg-emerald-600' : 'bg-gray-300'
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                          appRules?.passwordLogin ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 3. Always Running In Background */}
                <div className="p-3.5 bg-white rounded-xl border border-gray-200 shadow-2xs hover:border-[#001B3A]/30 transition-all">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${appRules?.alwaysRunningInBackground ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600'}`}>
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#001B3A] text-xs uppercase flex items-center gap-1.5">
                          <span>Enable/Disable Always Running In Background</span>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            appRules?.alwaysRunningInBackground ? 'bg-purple-100 text-purple-800' : 'bg-gray-200 text-gray-700'
                          }`}>
                            {appRules?.alwaysRunningInBackground ? 'AKTIF' : 'TIDAK AKTIF'}
                          </span>
                        </h4>
                        <p className="text-gray-600 text-[11px] mt-0.5 leading-normal">
                          Mengekalkan operasi aplikasi dan perkhidmatan PWA di latar belakang bagi memastikan sambungan masa nyata, cache luar talian, dan penyegerakan tanpa henti.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateAppRules && onUpdateAppRules({ alwaysRunningInBackground: !appRules?.alwaysRunningInBackground })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                        appRules?.alwaysRunningInBackground ? 'bg-purple-600' : 'bg-gray-300'
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                          appRules?.alwaysRunningInBackground ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 4. Kebenaran Akses Folder & Storan Peranti */}
                <div className="p-3.5 bg-white rounded-xl border-2 border-[#001B3A]/25 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-gray-200 pb-2">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          folderStatus?.permissionState === 'granted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {folderStatus?.permissionState === 'granted' ? (
                          <FolderCheck className="w-5 h-5" />
                        ) : (
                          <FolderOpen className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-black text-[#001B3A] text-xs uppercase">
                          Kebenaran Akses Folder &amp; Storan Peranti
                        </h4>
                        <p className="text-[11px] text-gray-600 mt-0.5 leading-normal">
                          Berikan kebenaran baca &amp; simpan terus ke folder peranti untuk fail sandaran (.json) dan dokumen (.docx).
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Folder & Storage Permission Status Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="font-bold text-gray-500 uppercase block text-[10px]">
                        Status Folder Peranti
                      </span>
                      <span className="font-black text-[#001B3A] block mt-0.5">
                        {folderStatus?.permissionState === 'granted'
                          ? `Dibenarkan (${folderStatus.folderName || 'Folder Dipilih'})`
                          : folderStatus?.permissionState === 'prompt'
                            ? `Perlu Sahkan (${folderStatus.folderName || 'Folder'})`
                            : folderStatus?.permissionState === 'denied'
                              ? 'Akses Ditolak'
                              : folderStatus?.permissionState === 'unsupported'
                                ? 'Guna Pemilih Folder Alternatif'
                                : 'Belum Dipilih'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="font-bold text-gray-500 uppercase block text-[10px]">
                        Storan Kekal Peranti
                      </span>
                      <span className="font-black text-[#001B3A] block mt-0.5">
                        {folderStatus?.storagePersisted ? 'Aktif (Dilindungi)' : 'Standard'}
                        {folderStatus?.storageEstimateMB
                          ? ` · ${folderStatus.storageEstimateMB.used} / ${folderStatus.storageEstimateMB.quota} MB`
                          : ''}
                      </span>
                    </div>
                  </div>

                  {folderFeedback && (
                    <div className="p-2.5 bg-[#001B3A] text-white rounded-lg text-[11px] font-bold flex items-center justify-between gap-2">
                      <span>{folderFeedback}</span>
                      <button
                        type="button"
                        onClick={() => setFolderFeedback(null)}
                        className="text-[#FFD700] hover:underline shrink-0 cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                  )}

                  {folderStatus?.isInIframe && (
                    <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-[11px] text-amber-950 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        Jika dibuka dalam tetingkap pratonton terbenam atau WebView, pelayar mungkin menyekat pemilih folder terus. Gunakan butang pilih folder alternatif atau buka dalam pelayar penuh / pasang sebagai PWA.
                      </span>
                    </div>
                  )}

                  <input
                    ref={fallbackFolderInputRef}
                    type="file"
                    multiple
                    {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        const rel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
                        const folderName = rel.split('/')[0] || 'Folder Peranti';
                        saveFallbackFolderLabel(folderName);
                        setFolderFeedback(
                          `Akses baca kepada folder "${folderName}" (${files.length} fail dikesan) berjaya dibenarkan.`
                        );
                        void refreshFolderStatus();
                      }
                      e.target.value = '';
                    }}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestDeviceFolderAccess();
                        setFolderFeedback(res.message);
                        await refreshFolderStatus();
                        if (!res.ok && res.requiresFallbackPicker) {
                          fallbackFolderInputRef.current?.click();
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#001B3A] hover:bg-[#002652] text-[#FFD700] font-bold text-xs border border-[#FFD700] shadow-xs transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {folderStatus?.permissionState === 'granted'
                          ? 'Tukar Folder Peranti'
                          : 'Beri Akses Folder Peranti'}
                      </span>
                    </button>

                    {folderStatus?.permissionState === 'prompt' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await verifyExistingFolderPermission();
                          setFolderFeedback(res.message);
                          await refreshFolderStatus();
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                      >
                        <FolderCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Sahkan Kebenaran</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestPersistentStoragePermission();
                        setFolderFeedback(res.message);
                        await refreshFolderStatus();
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#001B3A] font-bold text-xs border border-[#001B3A]/30 shadow-2xs transition-colors cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5 text-[#001B3A] shrink-0" />
                      <span>
                        {folderStatus?.storagePersisted ? 'Storan Kekal Aktif' : 'Beri Akses Storan Kekal'}
                      </span>
                    </button>

                    {folderStatus?.folderName && (
                      <button
                        type="button"
                        onClick={async () => {
                          await clearDeviceFolderAccess();
                          setFolderFeedback('Sambungan folder peranti telah diputuskan.');
                          await refreshFolderStatus();
                        }}
                        className="px-2.5 py-2 rounded-xl bg-gray-100 hover:bg-red-50 text-gray-700 hover:text-red-700 font-bold text-xs border border-gray-200 transition-colors cursor-pointer"
                      >
                        Putuskan Folder
                      </button>
                    )}
                  </div>
                </div>

                {/* 5. Keupayaan Aplikasi Web Progresif (PWA) */}
                <div className="p-3.5 bg-slate-50 rounded-xl border-2 border-[#001B3A]/20 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-2">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-[#001B3A]" />
                      <div>
                        <h4 className="font-black text-[#001B3A] text-xs uppercase">
                          Keupayaan PWA (Push, Sync &amp; Pasang)
                        </h4>
                        <p className="text-[11px] text-gray-600">
                          Urus pemasangan aplikasi, notifikasi web push, dan penyegerakan latar belakang.
                        </p>
                      </div>
                    </div>
                  </div>

                  {pwaFeedback && (
                    <div className="p-2.5 bg-[#001B3A] text-white rounded-lg text-[11px] font-bold flex items-center justify-between gap-2">
                      <span>{pwaFeedback}</span>
                      <button
                        type="button"
                        onClick={() => setPwaFeedback(null)}
                        className="text-[#FFD700] hover:underline shrink-0 cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <PWAInstallButton />

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestPushNotificationPermission();
                        setNotifPermission(res.permission);
                        setPwaFeedback(res.message);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-amber-50 text-[#001B3A] font-bold text-xs border border-[#001B3A]/30 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#001B3A]" />
                      <span>
                        {notifPermission === 'granted'
                          ? 'Notifikasi Push Aktif'
                          : 'Aktifkan Notifikasi Push'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await registerBackgroundSync();
                        await syncWidgetSummary(settings.agencyName || 'UTeM');
                        setPwaFeedback(res.message);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#001B3A] font-bold text-xs border border-[#001B3A]/30 shadow-2xs transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#001B3A]" />
                      <span>Daftar Background Sync</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await registerPeriodicSync();
                        setPwaFeedback(res.message);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-purple-50 text-[#001B3A] font-bold text-xs border border-[#001B3A]/30 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#001B3A]" />
                      <span>Daftar Periodic Sync</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 4: SYARAT DAN TERMA (T&C)
             ========================================================= */}
          {activeTab === 'terms' && (
            <div className="space-y-4 text-xs leading-relaxed text-gray-800">
              <div className="border-b pb-2">
                <h3 className="font-black text-sm text-[#001B3A] uppercase tracking-wide">
                  SYARAT DAN TERMA PENGGUNAAN APLIKASI
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Garis panduan rasmi dan penafian liabiliti keselamatan data.
                </p>
              </div>

              <div className="space-y-3.5 divide-y divide-gray-100">
                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    1. Tujuan Penggunaan Rasmi
                  </h4>
                  <p className="text-gray-700">
                    Aplikasi ini dibangunkan khusus sebagai kemudahan sokongan digital bagi memudahkan
                    urusan pencatatan, pelaporan, dan penjanaan dokumen tugas kepolisan seperti Buku
                    Poket Polima, Laporan Formal, Repot Polis Bantuan, serta Buku Station Diary (POL. 40).
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    2. Ketepatan & Integriti Maklumat
                  </h4>
                  <p className="text-gray-700">
                    Pengguna bertanggungjawab sepenuhnya terhadap kesahihan, ketepatan, dan kejujuran
                    setiap butiran maklumat, tarikh, masa, serta keterangan yang ditaip ke dalam sistem
                    sebelum dokumen dijana atau dicetak.
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    3. Kerahsiaan Data & Keselamatan
                  </h4>
                  <p className="text-gray-700">
                    Segala maklumat laporan, butiran pengadu, dan rekod perharian balai adalah
                    diklasifikasikan sebagai sulit. Pengguna dilarang menyebarkan dokumen yang dijana
                    kepada pihak luar yang tidak berkaitan tanpa kebenaran pihak pengurusan keselamatan.
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    4. Penyimpanan Data Setempat (Privasi)
                  </h4>
                  <p className="text-gray-700">
                    Aplikasi ini memproses dan menyimpan data secara setempat (local storage) di dalam
                    peranti pengguna. Pengguna disarankan untuk memuat turun atau menyimpan salinan PDF
                    bagi setiap laporan penting untuk mengelakkan kehilangan data.
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    5. Pematuhan Prosedur Operasi Standard (SOP)
                  </h4>
                  <p className="text-gray-700">
                    Dokumen hasil janaan komputer daripada aplikasi ini berfungsi untuk melancarkan
                    urusan dokumentasi dan hendaklah sentiasa digunakan selaras dengan garis panduan serta
                    arahan pentadbiran semasa agensi.
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-[#001B3A] text-xs uppercase mb-1">
                    6. Penafian Liabiliti
                  </h4>
                  <p className="text-gray-700">
                    Pihak pembangun tidak akan bertanggungjawab ke atas sebarang penyalahgunaan
                    aplikasi, kesilapan input oleh pengguna, atau kerosakan teknikal peranti semasa
                    aplikasi ini digunakan di lapangan. Ia bukanlah sebagai pengganti POL 5 dan SD sedia
                    ada.
                  </p>
                </div>

                <div className="pt-3 bg-amber-50 p-3.5 rounded-xl border border-amber-300">
                  <h4 className="font-black text-[#001B3A] text-xs uppercase mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#001B3A]" />
                    <span>7. Hak Cipta, Pembangun & Sumbangan Penyelenggaraan</span>
                  </h4>
                  <p className="text-gray-800 text-[11px] leading-relaxed mb-3">
                    Aplikasi ini dibangunkan oleh <strong>PB104170 Syaitul Mustakim</strong> dari{' '}
                    <strong>Agensi UTeM</strong>. Sebarang bentuk sumbangan ikhlas atau tajaan bagi
                    menampung kos pengiklanan, penyelenggaraan sistem, dan penyimpanan aplikasi di
                    Google Play Store amatlah dialu-alukan dan boleh disalurkan terus ke akaun berikut:
                  </p>

                  <div className="bg-white p-3 rounded-lg border border-amber-300 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-gray-500 font-bold uppercase">Bank:</p>
                      <p className="font-black text-sm text-[#001B3A]">Bank Muamalat</p>
                      <p className="text-[11px] text-gray-500 font-bold uppercase mt-1">Nombor Akaun:</p>
                      <p className="font-black text-sm tracking-wider text-black font-mono">
                        12050055977725
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyBankAccount}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg bg-[#001B3A] text-[#FFD700] hover:bg-[#002652] active:bg-[#00142b] font-bold text-xs transition-colors cursor-pointer shadow-xs"
                    >
                      {copiedBank ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>Disalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Salin No. Akaun</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-100 p-3.5 border-t border-gray-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-red-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Set Semula ke Lalai</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#001B3A] text-white font-bold text-xs hover:bg-[#002652] transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
