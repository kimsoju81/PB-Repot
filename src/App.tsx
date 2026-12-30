/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { ActiveModule, AppSettings, LibraryCategory, UserProfile, AppRules } from './types';
import { HomeDashboard } from './components/HomeDashboard';
import { PolimaModule } from './components/PolimaModule';
import { FormalReportModule } from './components/FormalReportModule';
import { PoliceReportModule } from './components/PoliceReportModule';
import { StationDiaryModule } from './components/StationDiaryModule';
import { SettingsModal } from './components/SettingsModal';
import { LibraryModal } from './components/LibraryModal';
import { PerpustakaanModule } from './components/PerpustakaanModule';
import { OnboardingModal } from './components/OnboardingModal';
import { SplashScreen } from './components/SplashScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { importDataFromJSON, savePolimaPage } from './services/storageService';
import { registerBackgroundSync, syncWidgetSummary } from './services/pwaService';

interface LaunchParamsLike {
  files?: Array<{ getFile: () => Promise<File> }>;
}

declare global {
  interface Window {
    launchQueue?: {
      setConsumer: (consumer: (launchParams: LaunchParamsLike) => void) => void;
    };
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('home');
  const [libraryCategory, setLibraryCategory] = useState<LibraryCategory>('polima');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsModalTab, setSettingsModalTab] = useState<'profil' | 'logo' | 'rules' | 'terms'>('profil');
  // Splash screen displayed on app launch before onboarding disclaimer
  const [showSplash, setShowSplash] = useState(true);
  // Onboarding Disclaimer modal is mandatory every time user opens PBreport
  const [hasAcceptedOnboarding, setHasAcceptedOnboarding] = useState(false);
  const [pwaNotice, setPwaNotice] = useState<string | null>(null);

  // Global text enlargement scale (0 = Normal, 1..4 = +1 hingga +4)
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('pb_font_scale');
      const parsed = stored ? Number(stored) : 0;
      if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 4) {
        return parsed;
      }
    } catch {
      // fallback
    }
    return 0;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', String(fontScale));
    try {
      localStorage.setItem('pb_font_scale', String(fontScale));
    } catch {
      // ignore storage errors
    }
  }, [fontScale]);

  const handleCycleFontScale = () => {
    setFontScale((prev) => {
      const next = (prev + 1) % 5;
      setPwaNotice(next === 0 ? 'Saiz teks ditetapkan semula (Asal).' : `Saiz teks dibesarkan: +${next} (maksimum +4)`);
      setTimeout(() => setPwaNotice(null), 2200);
      return next;
    });
  };

  // App Rules (Aturan) state
  const [appRules, setAppRules] = useState<AppRules>(() => {
    try {
      const stored = localStorage.getItem('pb_app_rules');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          biometricLogin: Boolean(parsed.biometricLogin),
          passwordLogin: parsed.passwordLogin !== undefined ? Boolean(parsed.passwordLogin) : true,
          alwaysRunningInBackground:
            parsed.alwaysRunningInBackground !== undefined
              ? Boolean(parsed.alwaysRunningInBackground)
              : true,
        };
      }
    } catch {
      // fallback
    }
    return {
      biometricLogin: false,
      passwordLogin: true,
      alwaysRunningInBackground: true,
    };
  });

  const handleUpdateAppRules = (newRules: Partial<AppRules>) => {
    setAppRules((prev) => {
      const updated = { ...prev, ...newRules };
      try {
        localStorage.setItem('pb_app_rules', JSON.stringify(updated));
      } catch (err) {
        console.warn('Gagal menyimpan aturan ke localStorage', err);
      }
      return updated;
    });
  };

  // Load user profile from localStorage
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const stored = localStorage.getItem('pb_user_profile');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          nama: parsed.nama ?? 'MOHD AZLAN BIN KASSIM',
          noKp: parsed.noKp ?? '900101-04-1234',
          noPolis: parsed.noPolis ?? 'PB 1042',
          noTelefon: parsed.noTelefon ?? '012-3456789',
          namaAgensi: parsed.namaAgensi ?? '',
          namaPenuhAgensi: parsed.namaPenuhAgensi ?? '',
          noStaf: parsed.noStaf ?? 'STF-4482',
          negeriBertugas: parsed.negeriBertugas ?? 'Melaka',
        };
      }
    } catch {
      // fallback
    }
    return {
      nama: 'MOHD AZLAN BIN KASSIM',
      noKp: '900101-04-1234',
      noPolis: 'PB 1042',
      noTelefon: '012-3456789',
      namaAgensi: '',
      namaPenuhAgensi: '',
      noStaf: 'STF-4482',
      negeriBertugas: 'Melaka',
    };
  });

  const handleUpdateProfile = (newProfile: Partial<UserProfile>) => {
    setUserProfile((prev: UserProfile) => {
      const updated = { ...prev, ...newProfile };
      try {
        localStorage.setItem('pb_user_profile', JSON.stringify(updated));
      } catch (err) {
        console.warn('Gagal menyimpan profil ke localStorage', err);
      }
      return updated;
    });
  };

  const handleOpenSettings = (tab: 'profil' | 'logo' | 'rules' | 'terms' = 'profil') => {
    setSettingsModalTab(tab);
    setIsSettingsOpen(true);
  };

  // Load custom logo, watermark, and agency settings from localStorage
  const [settings, setSettings] = useState<AppSettings>({
    customLogoUrl: null,
    customWatermarkUrl: null,
    agencyName: '',
    agencyFullName: '',
  });

  useEffect(() => {
    try {
      const storedLogo = localStorage.getItem('pb_utem_logo');
      const storedWatermark = localStorage.getItem('pb_utem_watermark');
      const storedAgencyName = localStorage.getItem('pb_agency_name') || '';
      const storedAgencyFullName = localStorage.getItem('pb_agency_fullname') || '';
      setSettings({
        customLogoUrl: storedLogo || null,
        customWatermarkUrl: storedWatermark || null,
        agencyName: storedAgencyName === 'UTeM' ? '' : storedAgencyName,
        agencyFullName:
          storedAgencyFullName === 'Universiti Teknikal Malaysia Melaka'
            ? ''
            : storedAgencyFullName,
      });
    } catch (err) {
      console.warn('Unable to access localStorage', err);
    }
  }, []);

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      try {
        if (newSettings.agencyName !== undefined) {
          localStorage.setItem('pb_agency_name', newSettings.agencyName);
        }
        if (newSettings.agencyFullName !== undefined) {
          localStorage.setItem('pb_agency_fullname', newSettings.agencyFullName);
        }
      } catch (err) {
        console.warn('Gagal menyimpan tetapan agensi ke localStorage', err);
      }
      return updated;
    });
  };

  const handleOpenLibrary = (cat?: LibraryCategory) => {
    if (cat) {
      setLibraryCategory(cat);
    }
    setActiveModule('library');
  };

  // Handle PWA launch params: shortcuts, note_taking, protocol_handlers, share_target, file_handlers
  useEffect(() => {
    const showNotice = (msg: string) => {
      setPwaNotice(msg);
      setTimeout(() => setPwaNotice(null), 5000);
    };

    const resolveModuleName = (raw: string | null): ActiveModule | null => {
      if (!raw) return null;
      const cleaned = raw.toLowerCase().replace(/^web\+pbreport:\/\//, '').replace(/^\/+/, '').split('/')[0];
      if (cleaned === 'polima' || cleaned === 'formal' || cleaned === 'police' || cleaned === 'diary' || cleaned === 'perpustakaan' || cleaned === 'library') {
        return cleaned;
      }
      return null;
    };

    try {
      const params = new URLSearchParams(window.location.search);
      const moduleParam = resolveModuleName(params.get('module'));
      const protocolParam = resolveModuleName(params.get('protocol'));
      const actionParam = params.get('action');

      if (actionParam === 'share-target') {
        const title = params.get('title') || '';
        const text = params.get('text') || '';
        const url = params.get('url') || '';
        const combined = [title, text, url].filter(Boolean).join(' — ').trim();
        if (combined) {
          const nowTime = new Date().toLocaleTimeString('ms-MY', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).replace(':', '') + ' HRS';
          savePolimaPage([
            {
              id: `share_${Date.now()}`,
              bill: 1,
              masa: nowTime,
              catatan: `[Dikongsi ke PBreport] ${combined}`,
              jumlahJam: '',
            },
          ]);
          setLibraryCategory('polima');
          setActiveModule('library');
          showNotice('Kandungan dikongsi berjaya disimpan ke Arkib Buku Poket Polima.');
          void registerBackgroundSync();
        }
      } else if (protocolParam) {
        setActiveModule(protocolParam);
      } else if (moduleParam) {
        setActiveModule(moduleParam);
        if (actionParam === 'new-note') {
          showNotice('Mod Nota Pantas: Sedia untuk catatan Buku Poket Polima baharu.');
        }
      }

      if (window.location.search) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch {
      // Ignore malformed query strings
    }

    // Handle OS File Handlers (.json backup or .txt note)
    if (typeof window !== 'undefined' && window.launchQueue) {
      window.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams?.files?.length) return;
        try {
          const fileHandle = launchParams.files[0];
          const file = await fileHandle.getFile();
          const content = await file.text();

          if (file.name.toLowerCase().endsWith('.json')) {
            const result = importDataFromJSON(content);
            showNotice(result.message);
            if (result.success) {
              setActiveModule('library');
              void registerBackgroundSync();
            }
          } else {
            const trimmed = content.trim();
            if (trimmed) {
              const nowTime = new Date().toLocaleTimeString('ms-MY', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              }).replace(':', '') + ' HRS';
              savePolimaPage([
                {
                  id: `file_${Date.now()}`,
                  bill: 1,
                  masa: nowTime,
                  catatan: `[Fail: ${file.name}] ${trimmed}`,
                  jumlahJam: '',
                },
              ]);
              setLibraryCategory('polima');
              setActiveModule('library');
              showNotice(`Fail teks "${file.name}" berjaya diimport ke Arkib Buku Poket Polima.`);
              void registerBackgroundSync();
            }
          }
        } catch {
          showNotice('Gagal membaca fail yang dibuka melalui PBreport.');
        }
      });
    }
  }, []);

  // Keep Adaptive Card Widget counts in sync with local archive
  useEffect(() => {
    void syncWidgetSummary(settings.agencyName || '');
  }, [activeModule, settings.agencyName]);

  // Listen for Background Sync completion notifications from Service Worker
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PBREPORT_SYNC_COMPLETE') {
        void syncWidgetSummary(settings.agencyName || '');
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [settings.agencyName]);

  return (
    <div className="min-h-screen bg-white text-black font-sans antialiased selection:bg-[#FFD700] selection:text-[#001B3A]">
      <OfflineIndicator />
      {pwaNotice && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-[#001B3A] text-white border-2 border-[#FFD700] rounded-xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 text-xs font-bold"
        >
          <span>{pwaNotice}</span>
          <button
            type="button"
            onClick={() => setPwaNotice(null)}
            className="text-[#FFD700] hover:underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}
      {/* Active Module Renderer */}
      {activeModule === 'home' && (
        <HomeDashboard
          onSelectModule={(mod) => setActiveModule(mod)}
          onOpenLibrary={handleOpenLibrary}
          settings={settings}
          onOpenSettings={(tab) => handleOpenSettings(tab)}
          fontScale={fontScale}
          onCycleFontScale={handleCycleFontScale}
        />
      )}

      {activeModule === 'polima' && (
        <PolimaModule
          onBackToHome={() => setActiveModule('home')}
          settings={settings}
        />
      )}

      {activeModule === 'formal' && (
        <FormalReportModule
          onBackToHome={() => setActiveModule('home')}
          settings={settings}
        />
      )}

      {activeModule === 'police' && (
        <PoliceReportModule
          onBackToHome={() => setActiveModule('home')}
          settings={settings}
        />
      )}

      {activeModule === 'diary' && (
        <StationDiaryModule
          onBackToHome={() => setActiveModule('home')}
          settings={settings}
        />
      )}

      {activeModule === 'library' && (
        <LibraryModal
          initialCategory={libraryCategory}
          onBackToHome={() => setActiveModule('home')}
          settings={settings}
        />
      )}

      {activeModule === 'perpustakaan' && (
        <PerpustakaanModule
          onBackToHome={() => setActiveModule('home')}
          onOpenSavedArchive={() => setActiveModule('library')}
          settings={settings}
        />
      )}

      {/* Settings Modal with 4 Tabs (Profil, Logo, Aturan, T&C) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        userProfile={userProfile}
        onUpdateProfile={handleUpdateProfile}
        appRules={appRules}
        onUpdateAppRules={handleUpdateAppRules}
        initialTab={settingsModalTab}
      />

      {/* Splash Screen Permulaan Aplikasi */}
      {showSplash && (
        <SplashScreen
          onFinish={() => setShowSplash(false)}
          agencyShort={settings.agencyName}
        />
      )}

      {/* Onboarding Disclaimer Modal - Wajib dipaparkan setiap kali membuka PBreport */}
      <OnboardingModal
        isOpen={!showSplash && !hasAcceptedOnboarding}
        onConfirm={() => setHasAcceptedOnboarding(true)}
      />
    </div>
  );
}
