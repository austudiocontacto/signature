// Descifra en el momento lo que pide la página, solo si la persona ya entró con la contraseña
const SAL = '4iAFJtlMoMZr3SPplMaODA==', VER = '91f751111387', RAIZ = new URL('./', self.location).pathname, T = new TextEncoder(), PASE = '2vVf2EPeX153bSVGm8MOD9bfYacIBVPWEFQ04D76SQo', nombres = new Map(); let llave = null, fallo = 'sin intentos';
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary' };
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const lee = () => new Promise((ok) => { const q = indexedDB.open('signature', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onerror = () => ok(null); q.onsuccess = () => { const d = q.result, g = d.transaction('k').objectStore('k').get('llave'); g.onsuccess = () => { d.close(); ok(g.result?.sal === SAL && g.result.bits ? g.result.bits : null); }; g.onerror = () => ok(null); }; });
// Safari no siempre puede leer aquí una llave guardada por la página: se guardan solo los datos y la llave se arma en este archivo.
// En la versión abierta ni siquiera se guarda nada: la llave sale del propio archivo
const abierta = async () => crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(SAL), (c) => c.charCodeAt(0)), iterations: +'1000' }, await crypto.subtle.importKey('raw', T.encode(PASE.normalize('NFC')), 'PBKDF2', false, ['deriveBits']), 512);
async function arma() {
  const bits = PASE ? await abierta() : await lee(); if (!bits) return null;
  return { aes: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['decrypt']), mac: await crypto.subtle.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
}
async function nombre(r) { if (!nombres.has(r)) nombres.set(r, [...new Uint8Array(await crypto.subtle.sign('HMAC', llave.mac, T.encode(`${VER}/${r}`)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40)); return nombres.get(r); }
// Videos en partes: cada respuesta lleva hasta una parte y el navegador pide la que sigue. La siguiente se adelanta
const PARTES = JSON.parse('{"intro/h.mp4":39995804,"intro/v.mp4":23253396}'), PARTE = 1 << 20, listas = new Map();
function parte(r, i) {
  const k = `${r}#${i}`; if (listas.has(k)) return listas.get(k);
  const p = (async () => { const s = await fetch(`${RAIZ}d/${await nombre(k)}`, { cache: 'force-cache' }); if (!s.ok) throw new Error(`parte ${s.status}`); const c = new Uint8Array(await s.arrayBuffer()); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.subarray(0, 12), additionalData: T.encode(k) }, llave.aes, c.subarray(12)); })();
  listas.set(k, p); p.catch(() => listas.delete(k)); if (listas.size > 5) listas.delete(listas.keys().next().value); return p;
}
async function video(q, r) {
  const n = PARTES[r], fin = Math.ceil(n / PARTE), h = { 'Content-Type': 'video/mp4', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' }, g = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || '');
  if (!g) { const L = []; for (let i = 0; i < fin; i++) L.push(await parte(r, i)); return new Response(new Blob(L), { headers: h }); }
  const a = +g[1]; if (a >= n) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  const i = Math.floor(a / PARTE), z = Math.min(g[2] ? +g[2] : n - 1, n - 1, (i + 1) * PARTE - 1), d = await parte(r, i); if (i + 1 < fin) parte(r, i + 1).catch(() => {});
  h['Content-Range'] = `bytes ${a}-${z}/${n}`; h['Content-Length'] = String(z - a + 1); return new Response(d.slice(a - i * PARTE, z - i * PARTE + 1), { status: 206, headers: h });
}
async function sirve(q, r) {
  const nav = q.mode === 'navigate', puerta = () => fetch(self.registration.scope, { cache: 'no-cache' });
  if (!llave || (nav && !PASE)) { llave = await arma(); nombres.clear(); } if (!llave) fallo = 'llave'; if (!llave) return nav ? puerta() : fetch(q); if (PARTES[r]) return video(q, r);
  const s = await fetch(`${RAIZ}d/${await nombre(r)}`, { cache: nav ? 'no-cache' : 'force-cache' }); if (!s.ok && nav) fallo = `archivo ${s.status}`; if (!s.ok) return nav ? puerta() : new Response('', { status: s.status });
  const c = new Uint8Array(await s.arrayBuffer()); let d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.subarray(0, 12), additionalData: T.encode(r) }, llave.aes, c.subarray(12));
  const x = r.split('.').pop(), h = { 'Content-Type': TIPO[x] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (/^(html|js|css|json|svg|wasm)$/.test(x)) d = await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h['Content-Length'] = String(d.byteLength);
  if (nav) return new Response(d, { headers: h });
  const g = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || ''); h['Accept-Ranges'] = 'bytes';
  if (g) { const a = +g[1], z = Math.min(g[2] ? +g[2] : d.byteLength - 1, d.byteLength - 1); h['Content-Range'] = `bytes ${a}-${z}/${d.byteLength}`; return new Response(d.slice(a, z + 1), { status: 206, headers: h }); }
  return new Response(d, { headers: h });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(RAIZ)) return;
  const r = decodeURIComponent(u.pathname.slice(RAIZ.length)) || 'index.html'; if (r === 'estado') { e.respondWith(new Response(fallo, { headers: { 'Cache-Control': 'no-store' } })); return; }
  if (/^(sw\.js|llave\.js|v\.txt|robots\.txt|d\/)/.test(r)) return;
  e.respondWith(sirve(e.request, r).catch((err) => { console.error(err); if (e.request.mode === 'navigate') fallo = `${err?.name}: ${err?.message}`.slice(0, 90); return e.request.mode === 'navigate' ? fetch(e.request) : new Response('', { status: 500 }); }));
});
