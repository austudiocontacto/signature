(() => {
  const $ = (i) => document.getElementById(i), T = new TextEncoder(), aviso = (t) => { $('aviso').textContent = t; };
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('signature', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const guarda = async (v) => { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').put(v, 'llave'); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); };
  const lee = async () => { const d = await db(); return new Promise((ok) => { const q = d.transaction('k').objectStore('k').get('llave'); q.onsuccess = () => { d.close(); ok(q.result); }; q.onerror = () => ok(null); }); };
  const SAL = '00snbJNgh1vP3G6f0bXVMg==';
  const version = async () => (await (await fetch('v.txt', { cache: 'no-store' })).text()).trim();
  async function abre() {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await reg.update().catch(() => {});
    // Si llega una versión nueva, espera a que tome el control antes de recargar
    const nuevo = reg.installing || reg.waiting; if (nuevo && nuevo.state !== 'activated') await new Promise((ok) => { nuevo.addEventListener('statechange', () => { if (nuevo.state === 'activated' || nuevo.state === 'redundant') ok(); }); setTimeout(ok, 6000); });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((ok) => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); });
    location.reload();
  }
  if (!window.crypto?.subtle || !navigator.serviceWorker) { aviso('Este navegador no puede abrir la página. Prueba con Chrome, Safari o Edge actualizados, fuera del modo privado.'); $('b').disabled = true; return; }
  // Si ya había entrado y el navegador recargó sin caché, vuelve a abrir solo
  lee().then(async (k) => { if (k?.sal !== SAL) return; const c = `v-${await version()}`, n = +(sessionStorage.getItem(c) || 0); if (n < 2) { sessionStorage.setItem(c, n + 1); await abre(); } }).catch(() => {});
  $('f').addEventListener('submit', async (e) => {
    e.preventDefault(); $('b').disabled = true; aviso('');
    try {
      const m = await crypto.subtle.importKey('raw', T.encode($('c').value.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(SAL), (c) => c.charCodeAt(0)), iterations: +'600000' }, m, 512);
      const aes = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['decrypt']), mac = await crypto.subtle.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const ver = await version(), h = [...new Uint8Array(await crypto.subtle.sign('HMAC', mac, T.encode(`${ver}/index.html`)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
      const r = await fetch(`d/${h}`); if (r.status === 404) { aviso('Esa contraseña no es correcta.'); $('b').disabled = false; $('c').select(); return; } if (!r.ok) throw new Error(r.status);
      await guarda({ sal: SAL, aes, mac }); sessionStorage.removeItem(`v-${ver}`); $('c').value = ''; await abre();
    } catch (err) { console.error(err); aviso('No se pudo abrir. Revisa tu conexión e inténtalo de nuevo.'); $('b').disabled = false; }
  });
})();
