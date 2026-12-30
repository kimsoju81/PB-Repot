import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Module-level store so beforeinstallprompt is captured even if it fires
// before HomeDashboard mounts (e.g., while OnboardingModal is open).
let capturedPrompt: BeforeInstallPromptEvent | null = null;
let capturedInstalled = false;
let globalListenerAttached = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function checkStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const isStandaloneDisplay =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: tabbed)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches;
    const isIOSStandalone =
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const isAndroidTWA =
      typeof document !== 'undefined' &&
      document.referrer.startsWith('android-app://');
    return isStandaloneDisplay || isIOSStandalone || isAndroidTWA;
  } catch {
    return false;
  }
}

export function initPWAInstallListener(): void {
  if (globalListenerAttached || typeof window === 'undefined') return;
  globalListenerAttached = true;

  capturedInstalled = checkStandaloneMode();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    capturedInstalled = true;
    capturedPrompt = null;
    notifySubscribers();
  });

  try {
    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => {
      capturedInstalled = checkStandaloneMode();
      notifySubscribers();
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleDisplayChange);
    } else if (typeof mq.addListener === 'function') {
      // Fallback for older browsers such as ChromeOS 103
      mq.addListener(handleDisplayChange);
    }
  } catch {
    // Ignore matchMedia listener errors
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    initPWAInstallListener();
    return capturedPrompt;
  });
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    initPWAInstallListener();
    return capturedInstalled || checkStandaloneMode();
  });
  const [isIOS, setIsIOS] = useState(false);
  const [isChromeOS, setIsChromeOS] = useState(false);

  useEffect(() => {
    initPWAInstallListener();

    const syncState = () => {
      setDeferredPrompt(capturedPrompt);
      setIsInstalled(capturedInstalled || checkStandaloneMode());
    };

    syncState();
    subscribers.add(syncState);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setIsChromeOS(/cros/.test(userAgent));

    return () => {
      subscribers.delete(syncState);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    const promptEvent = deferredPrompt || capturedPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        capturedInstalled = true;
        capturedPrompt = null;
        notifySubscribers();
        return true;
      }
      // Clear consumed prompt event
      capturedPrompt = null;
      notifySubscribers();
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: !!(deferredPrompt || capturedPrompt),
    isInstalled,
    isIOS,
    isChromeOS,
    install,
  };
}
