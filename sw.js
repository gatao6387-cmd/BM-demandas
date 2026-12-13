self.addEventListener('install', e => {
    e.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', e => {
    e.waitUntil((async () => {
        for (const k of await caches.keys()) {
            if (k.startsWith('bm-demanda-')) {
                await caches.delete(k);
            }
        }

        await self.clients.claim();
    })());
});

self.addEventListener('push', e => {

    let p = {};

    try {
        p = e.data?.json() || {};
    } catch {
        p = {};
    }

    const titulo =
        typeof p.title === 'string' && p.title.trim()
            ? p.title.trim()
            : 'BM Demanda';

    const mensagem =
        typeof p.body === 'string' && p.body.trim()
            ? p.body.trim()
            : 'Você tem um novo lembrete. Abra o aplicativo para consultar.';

    e.waitUntil((async () => {

        await self.registration.showNotification(titulo, {
            body: mensagem,
            icon: './icon-192.png',
            badge: './icon-192.png',
            tag: p.tag || 'bm-lembrete',
            data: {
                id: p.notificacao_id,
                demanda_id: p.demanda_id,
                tipo: p.tipo
            }
        });

        try {
            await self.navigator.setAppBadge?.();
        } catch {}

        for (const c of await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        })) {
            c.postMessage({
                type: 'BM_BADGE_REFRESH'
            });
        }

    })());

});

self.addEventListener('notificationclick', e => {

    e.notification.close();

    e.waitUntil((async () => {

        const id = e.notification.data?.id;

        if (!/^[0-9a-f-]{36}$/i.test(id || '')) {
            return;
        }

        const url = new URL('./', self.registration.scope);

        url.searchParams.set('notificacao', id);

        for (const c of await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        })) {

            if (c.url.startsWith(self.registration.scope)) {

                await c.focus();

                c.postMessage({
                    type: 'BM_NOTIFICATION',
                    id
                });

                return;
            }
        }

        await self.clients.openWindow(url.href);

    })());

});
