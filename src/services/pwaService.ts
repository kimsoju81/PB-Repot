import { registerSW } from 'virtual:pwa-register';
import {
  getSavedPolima,
  getSavedFormal,
  getSavedPolice,
  getSavedStationDiary,
} from './storageService';

export const SYNC_TAG = 'pbreport-sync-records';
export const PERIODIC_SYNC_TAG = 'pbreport-periodic-refresh';

export interface PWACapabilityStatus {
  serviceWorkerSupported: boolean;
  backgroundSyncSupported: boolean;
  periodicSyncSupported: boolean;
  notificationsSupported: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
}

let swInitialized = false;

export function initPWAServiceWorker(): void {
  if (swInitialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  swInitialized = true;

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Attempt background & periodic sync registration non-blockingly
      void registerBackgroundSync();
      void registerPeriodicSync();
      void syncWidgetSummary();
    },
    onRegisterError(error) {
      console.warn('Pendaftaran Service Worker gagal:', error);
    },
  });
}

export function getPWACapabilityStatus(): PWACapabilityStatus {
  const serviceWorkerSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const backgroundSyncSupported =
    serviceWorkerSupported && typeof window !== 'undefined' && 'SyncManager' in window;
  const periodicSyncSupported =
    serviceWorkerSupported && typeof window !== 'undefined' && 'PeriodicSyncManager' in window;
  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;

  return {
    serviceWorkerSupported,
    backgroundSyncSupported,
    periodicSyncSupported,
    notificationsSupported,
    notificationPermission: notificationsSupported ? Notification.permission : 'unsupported',
  };
}

/**
 * Registers a one-off Background Sync task so deferred operations run once connectivity is stable.
 */
export async function registerBackgroundSync(): Promise<{ ok: boolean; message: string }> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: false, message: 'Service Worker tidak disokong pada pelayar ini.' };
  }

  try {
    const registration = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
      sync?: { register: (tag: string) => Promise<void> };
    };

    if (registration.sync) {
      await registration.sync.register(SYNC_TAG);
      return { ok: true, message: 'Background Sync berjaya didaftarkan.' };
    }
    return { ok: false, message: 'API Background Sync tidak disokong pada pelayar ini.' };
  } catch {
    return { ok: false, message: 'Pendaftaran Background Sync tidak tersedia buat masa ini.' };
  }
}

/**
 * Registers Periodic Background Sync to refresh cached data & widgets periodically in the background.
 */
export async function registerPeriodicSync(
  minIntervalMs = 24 * 60 * 60 * 1000
): Promise<{ ok: boolean; message: string }> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: false, message: 'Service Worker tidak disokong pada pelayar ini.' };
  }

  try {
    const registration = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
      periodicSync?: {
        register: (tag: string, options: { minInterval: number }) => Promise<void>;
      };
    };

    if (!registration.periodicSync) {
      return { ok: false, message: 'API Periodic Sync tidak disokong pada pelayar ini.' };
    }

    if ('permissions' in navigator) {
      try {
        const permStatus = await navigator.permissions.query({
          name: 'periodic-background-sync' as PermissionName,
        });
        if (permStatus.state !== 'granted') {
          return {
            ok: false,
            message: 'Periodic Sync memerlukan aplikasi dipasang sebagai PWA terlebih dahulu.',
          };
        }
      } catch {
        // Some browsers do not expose periodic-background-sync in Permissions API
      }
    }

    await registration.periodicSync.register(PERIODIC_SYNC_TAG, {
      minInterval: minIntervalMs,
    });
    return { ok: true, message: 'Periodic Sync berkala berjaya diaktifkan.' };
  } catch {
    return { ok: false, message: 'Periodic Sync tidak dapat didaftarkan pada pelayar ini.' };
  }
}

/**
 * Requests Web Push Notification permission and optionally triggers a verification notification via SW.
 */
export async function requestPushNotificationPermission(): Promise<{
  granted: boolean;
  permission: NotificationPermission | 'unsupported';
  message: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      granted: false,
      permission: 'unsupported',
      message: 'Notifikasi Web Push tidak disokong pada peranti ini.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await showAppNotification(
        'Notifikasi PBreport Diaktifkan',
        'Anda akan menerima peringatan rekod dan status sandaran Polis Bantuan.'
      );
      return {
        granted: true,
        permission,
        message: 'Notifikasi Web Push berjaya diaktifkan!',
      };
    }

    return {
      granted: false,
      permission,
      message:
        permission === 'denied'
          ? 'Kebenaran notifikasi ditolak di tetapan pelayar.'
          : 'Permintaan notifikasi ditutup tanpa kebenaran.',
    };
  } catch {
    return {
      granted: false,
      permission: Notification.permission,
      message: 'Tidak dapat memohon kebenaran notifikasi.',
    };
  }
}

/**
 * Displays a notification via the active Service Worker registration (fallback to Notification constructor).
 */
export async function showAppNotification(title: string, body: string, url = '/'): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          data: { url },
        });
        return true;
      }
    }
    new Notification(title, { body, icon: '/pwa-192x192.png' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Sends current archive counts to the Service Worker so Windows Adaptive Card Widgets stay up-to-date.
 */
export async function syncWidgetSummary(agencyShort = ''): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const worker = registration.active || navigator.serviceWorker.controller;
    if (!worker) return;

    const cleanAgency = agencyShort.trim();
    worker.postMessage({
      type: 'PBREPORT_UPDATE_WIDGET',
      payload: {
        title: cleanAgency ? `PBreport — Polis Bantuan ${cleanAgency}` : 'PBreport — Polis Bantuan',
        subtitle: 'Ringkasan Dokumen & Rekod Rasmi',
        polimaCount: getSavedPolima().length,
        formalCount: getSavedFormal().length,
        policeCount: getSavedPolice().length,
        diaryCount: getSavedStationDiary().length,
        updatedAt: new Date().toLocaleString('ms-MY'),
      },
    });
  } catch {
    // Non-critical
  }
}
