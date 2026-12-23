// Descifra en el momento lo que pide la página, solo si la persona ya entró con la contraseña
const SAL = 'SNBwBuToRt7yzKchqK0TAg==', VER = 'cd85472b3e2b', RAIZ = new URL('./', self.location).pathname, T = new TextEncoder(), nombres = new Map(); let llave = null;
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary' };
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const lee = () => new Promise((ok) => { const q = indexedDB.open('signature', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onerror = () => ok(null); q.onsuccess = () => { const d = q.result, g = d.transaction('k').objectStore('k').get('llave'); g.onsuccess = () => { d.close(); ok(g.result?.sal === SAL ? g.result : null); }; g.onerror = () => ok(null); }; });
async function nombre(r) { if (!nombres.has(r)) nombres.set(r, [...new Uint8Array(await crypto.subtle.sign('HMAC', llave.mac, T.encode(`${VER}/${r}`)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40)); return nombres.get(r); }
async function sirve(q, r) {
  const nav = q.mode === 'navigate', puerta = () => fetch(self.registration.scope, { cache: 'no-cache' });
  if (nav || !llave) { llave = await lee(); nombres.clear(); } if (!llave) return nav ? puerta() : fetch(q);
  const s = await fetch(`${RAIZ}d/${await nombre(r)}`, { cache: nav ? 'no-cache' : 'force-cache' }); if (!s.ok) return nav ? puerta() : new Response('', { status: s.status });
  const c = new Uint8Array(await s.arrayBuffer()); let d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.subarray(0, 12), additionalData: T.encode(r) }, llave.aes, c.subarray(12));
  const x = r.split('.').pop(), h = { 'Content-Type': TIPO[x] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (/^(html|js|css|json|svg|wasm)$/.test(x)) return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip')), { headers: h });
  const g = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || ''); h['Accept-Ranges'] = 'bytes';
  if (g) { const a = +g[1], z = Math.min(g[2] ? +g[2] : d.byteLength - 1, d.byteLength - 1); h['Content-Range'] = `bytes ${a}-${z}/${d.byteLength}`; return new Response(d.slice(a, z + 1), { status: 206, headers: h }); }
  return new Response(d, { headers: h });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(RAIZ)) return;
  const r = decodeURIComponent(u.pathname.slice(RAIZ.length)) || 'index.html'; if (/^(sw\.js|llave\.js|v\.txt|robots\.txt|d\/)/.test(r)) return;
  e.respondWith(sirve(e.request, r).catch((err) => { console.error(err); return e.request.mode === 'navigate' ? fetch(e.request) : new Response('', { status: 500 }); }));
});
