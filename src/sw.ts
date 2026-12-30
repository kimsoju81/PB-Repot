/// <reference lib="webworker" />

export {};

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST?: Array<string | { url: string; revision?: string | null }>;
  widgets?: {
    updateByTag: (
      tag: string,
      payload: { template?: string; data?: string }
    ) => Promise<void>;
    getByTag: (tag: string) => Promise<unknown>;
  };
};

interface SyncEvent extends ExtendableEvent {
  readonly tag: string;
  readonly lastChance: boolean;
}

interface PeriodicSyncEvent extends ExtendableEvent {
  readonly tag: string;
}

interface WidgetEvent extends ExtendableEvent {
  readonly widget?: {
    definition?: {
      tag?: string;
      msAcTemplate?: string;
      data?: string;
    };
  };
  readonly action?: string;
}

const CACHE_NAME = 'pbreport-pwa-v2';
const WIDGET_TAG = 'pbreport-summary';
const SYNC_TAG = 'pbreport-sync-records';
const PERIODIC_SYNC_TAG = 'pbreport-periodic-refresh';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/app-icon.png',
  '/favicon.ico',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/widgets/pbreport-template.json',
  '/widgets/pbreport-data.json',
];

// Collect precache entries injected by vite-plugin-pwa (injectManifest)
const manifestEntries = (self.__WB_MANIFEST || []).map((entry) =>
  typeof entry === 'string' ? entry : entry.url
);

const PRECACHE_URLS = Array.from(new Set([...CORE_ASSETS, ...manifestEntries]));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(url).catch(() => {
              // Ignore individual non-critical asset fetch issues during dev
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({
            offline: true,
            message: 'Mod luar talian aktif. Data tempatan digunakan.',
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      )
    );
    return;
  }

  // Network-first for navigation requests with offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match('/index.html')) || Response.error();
        })
    );
    return;
  }

  // Stale-while-revalidate for static assets
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const networkFetch = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || Response.error());

      return cachedResponse || networkFetch;
    })
  );
});

// ==========================================
// 1. BACKGROUND SYNC API
// ==========================================
self.addEventListener('sync', (rawEvent) => {
  const event = rawEvent as SyncEvent;
  if (event.tag === SYNC_TAG) {
    event.waitUntil(performBackgroundSync());
  }
});

async function performBackgroundSync() {
  try {
    const res = await fetch('/api/pwa/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'background-sync',
        syncedAt: new Date().toISOString(),
      }),
    });

    if (res.ok) {
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        client.postMessage({
          type: 'PBREPORT_SYNC_COMPLETE',
          syncedAt: new Date().toISOString(),
        });
      }
    }
  } catch {
    // Browser will automatically retry Background Sync when network stabilizes
  }
}

// ==========================================
// 2. PERIODIC BACKGROUND SYNC API
// ==========================================
self.addEventListener('periodicsync', (rawEvent) => {
  const event = rawEvent as PeriodicSyncEvent;
  if (event.tag === PERIODIC_SYNC_TAG) {
    event.waitUntil(performPeriodicRefresh());
  }
});

async function performPeriodicRefresh() {
  try {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled([
      cache.add('/manifest.json'),
      cache.add('/widgets/pbreport-template.json'),
      cache.add('/widgets/pbreport-data.json'),
      fetch('/api/pwa/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'periodic-sync',
          syncedAt: new Date().toISOString(),
        }),
      }),
    ]);

    await updateAdaptiveWidget();
  } catch {
    // Keep existing cached assets if offline
  }
}

// ==========================================
// 3. WEB PUSH NOTIFICATIONS API
// ==========================================
self.addEventListener('push', (event) => {
  let payload = {
    title: 'PBreport — Polis Bantuan',
    body: 'Terdapat kemaskini atau peringatan rekod dokumen rasmi anda.',
    url: '/',
    tag: 'pbreport-push',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

// ==========================================
// 4. WINDOWS PWA WIDGETS API
// ==========================================
async function updateAdaptiveWidget(customData?: Record<string, unknown>) {
  if (!self.widgets) return;
  try {
    const templateRes = await fetch('/widgets/pbreport-template.json');
    const template = await templateRes.text();

    let dataObj: Record<string, unknown>;
    if (customData) {
      dataObj = customData;
    } else {
      const dataRes = await fetch('/widgets/pbreport-data.json');
      dataObj = await dataRes.json();
    }

    await self.widgets.updateByTag(WIDGET_TAG, {
      template,
      data: JSON.stringify(dataObj),
    });
  } catch {
    // Widget API unavailable or offline
  }
}

self.addEventListener('widgetinstall' as any, (rawEvent: Event) => {
  const event = rawEvent as WidgetEvent;
  event.waitUntil(updateAdaptiveWidget());
});

self.addEventListener('widgetresume' as any, (rawEvent: Event) => {
  const event = rawEvent as WidgetEvent;
  event.waitUntil(updateAdaptiveWidget());
});

self.addEventListener('widgetclick' as any, (rawEvent: Event) => {
  const event = rawEvent as WidgetEvent;
  if (event.action === 'refresh-widget') {
    event.waitUntil(updateAdaptiveWidget());
  }
});

// Listen for messages from client pages (e.g., widget data updates or skipWaiting)
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'PBREPORT_UPDATE_WIDGET' && data.payload) {
    event.waitUntil(updateAdaptiveWidget(data.payload));
  }
});
