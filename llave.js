(() => {
  const $ = (i) => document.getElementById(i), T = new TextEncoder(), aviso = (t) => { $('aviso').textContent = t; };
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('signature', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const guarda = async (v) => { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').put(v, 'llave'); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); };
  const lee = async () => { const d = await db(); return new Promise((ok) => { const q = d.transaction('k').objectStore('k').get('llave'); q.onsuccess = () => { d.close(); ok(q.result); }; q.onerror = () => ok(null); }); };
  const SAL = 'X0uoX660lkwIa9p0EZh+4A==', PASE = 'Tg54XfVUmwfBMTm-oj4WZdaeNkQ2aI8b1n9O04eNWD4';
  const version = async () => (await (await fetch('v.txt', { cache: 'no-store' })).text()).trim();
  async function abre(otra) {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await reg.update().catch(() => {});
    // Si llega una versión nueva, espera a que tome el control antes de recargar
    const nuevo = reg.installing || reg.waiting; if (nuevo && nuevo.state !== 'activated') await new Promise((ok) => { nuevo.addEventListener('statechange', () => { if (nuevo.state === 'activated' || nuevo.state === 'redundant') ok(); }); setTimeout(ok, 6000); });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller && (nuevo || reg.active?.state !== 'activated')) await new Promise((ok) => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); });
    if (otra) location.replace(`./?r=${Date.now()}`); else location.reload();
  }
  if (typeof DecompressionStream === 'undefined') { aviso('Actualiza el sistema de tu dispositivo para ver esta página, o ábrela en otro.'); $('b').disabled = true; return; }
  if (!window.crypto?.subtle || !navigator.serviceWorker) { aviso('Abre este enlace en Safari, Chrome o Edge, fuera del modo privado y de las ventanas internas de otras apps.'); $('b').disabled = true; return; }
  // Si ya había entrado y el navegador recargó sin caché, vuelve a abrir solo
  (PASE ? Promise.resolve(null) : lee().catch(() => null)).then(async (k) => {
    const mia = k?.sal === SAL && !!k.bits; if (!mia && !PASE) return; const c = `v-${await version()}`, ya = Date.now(), n = JSON.parse(sessionStorage.getItem(c) || '[]').filter?.((t) => ya - t < 15000) ?? [];
    // Cinco intentos en 15 segundos: algo impide abrir, mejor avisar que recargar sin fin
    if (n.length < 5) { sessionStorage.setItem(c, JSON.stringify([...n, ya])); if (PASE || mia) await abre(n.length > 2); } else if (PASE) {
      const d = navigator.serviceWorker.controller ? await fetch('estado', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : `estado ${r.status}`)).catch(() => 'sin respuesta') : 'sin control';
      aviso(`No se pudo abrir. Cierra esta pestaña y entra de nuevo con el enlace. (Detalle: ${d})`);
    }
  }).catch((err) => { console.error(err); if (PASE) aviso('No se pudo abrir. Revisa tu conexión y recarga la página.'); });
  async function entra(clave) {
    $('b').disabled = true; aviso('');
    try {
      const m = await crypto.subtle.importKey('raw', T.encode(clave.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(SAL), (c) => c.charCodeAt(0)), iterations: +'1000' }, m, 512);
      const aes = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['decrypt']), mac = await crypto.subtle.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const ver = await version(), h = [...new Uint8Array(await crypto.subtle.sign('HMAC', mac, T.encode(`${ver}/index.html`)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
      const r = await fetch(`d/${h}`); if (r.status === 404 && !PASE) { aviso('Esa contraseña no es correcta.'); $('b').disabled = false; $('c').select(); return; } if (!r.ok) throw new Error(r.status);
      await guarda({ sal: SAL, bits }); if (!PASE) sessionStorage.removeItem(`v-${ver}`); $('c').value = ''; await abre();
    } catch (err) { console.error(err); aviso(`No se pudo abrir. Revisa tu conexión y ${PASE ? 'recarga la página' : 'inténtalo de nuevo'}.`); $('b').disabled = false; }
  }
  $('f').addEventListener('submit', (e) => { e.preventDefault(); entra($('c').value); });
})();
