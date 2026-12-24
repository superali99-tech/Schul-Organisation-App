/* Schulplan Max – Kamera im Vollbild (für Fotos zur Stunde und zum Auswerten von Tests) */
'use strict';

const MxCam = {
  on: null,
  has: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  // Öffnet die Kamera. o.shot(blob) je Foto, o.frame(video, el) je Bild, o.multi: mehrere Fotos hintereinander
  async open(o = {}) {
    if (!MxCam.has()) return MxCam.files(o);
    let stream; const want = (deviceId) => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }), width: { ideal: 2560 }, height: { ideal: 1920 } } });
    try { stream = await want(); } catch (e) { UI.toast('Kein Zugriff auf die Kamera. Du kannst stattdessen ein Bild auswählen.', { ms: 4500 }); return MxCam.files(o); }
    const el = document.createElement('div'); el.id = 'mx-cam'; el.className = o.cls || '';
    el.innerHTML = `<video playsinline muted autoplay></video>${o.over || ''}<div class="cam-t"><button data-c="x" aria-label="Schließen">${icon('x')}</button><p>${esc(o.hint || '')}</p><button data-c="torch" aria-label="Licht" hidden>${icon('zap')}</button><button data-c="flip" aria-label="Kamera wechseln" hidden>${icon('refresh-cw')}</button></div>
      <div class="cam-b"><button data-c="file" aria-label="Bild auswählen">${icon('image')}</button><button data-c="shot" class="cam-s" aria-label="Foto aufnehmen"></button><button data-c="ok" class="cam-ok" ${o.multi ? '' : 'hidden'}><b>0</b>Fertig</button></div>`;
    document.body.appendChild(el); document.body.classList.add('cam-open'); MxFull.awake(true);
    const video = el.querySelector('video'), q = (c) => el.querySelector(`[data-c="${c}"]`); let done = false, n = 0, busy = false, torch = false, devs = [], di = 0;
    const attach = async (s) => { stream = s; video.srcObject = s; video.play().catch(() => {}); const tr = s.getVideoTracks()[0]; let caps = {}; try { caps = tr.getCapabilities ? tr.getCapabilities() : {}; } catch (e) { /* egal */ } q('torch').hidden = !caps.torch; torch = false; try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); } catch (e) { devs = []; } q('flip').hidden = devs.length < 2; };
    const close = () => { if (done) return; done = true; MxCam.on = null; stream.getTracks().forEach((t) => t.stop()); el.remove(); document.body.classList.remove('cam-open'); if (!Timer.running) MxFull.awake(false); if (o.close) o.close(n); };
    MxCam.on = { el, video, close, shoot: () => take() };
    const take = async () => {
      if (busy || done || video.readyState < 2) return; busy = true; el.classList.add('flash'); Native.call('vibrate', 20);
      let blob = null; const tr = stream.getVideoTracks()[0];
      if (!o.fast && 'ImageCapture' in window) { try { blob = await Promise.race([new ImageCapture(tr).takePhoto(), new Promise((r) => setTimeout(() => r(null), 2500))]); } catch (e) { blob = null; } }
      if (!blob) { const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0); blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); }
      n++; el.classList.remove('flash'); q('ok').querySelector('b').textContent = n; q('ok').classList.add('on');
      try { await o.shot(blob, MxCam.on); } catch (e) { console.error(e); } busy = false; if (!o.multi) close();
    };
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
      if (c === 'x' || c === 'ok') close(); else if (c === 'shot') take();
      else if (c === 'file') { close(); MxCam.files(o); }
      else if (c === 'torch') { torch = !torch; try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch }] }); b.classList.toggle('on', torch); } catch (err) { /* geht nicht */ } }
      else if (c === 'flip') { di = (di + 1) % devs.length; const old = stream; try { old.getTracks().forEach((t) => t.stop()); await attach(await want(devs[di].deviceId)); } catch (err) { UI.toast('Diese Kamera geht gerade nicht', { type: 'err' }); try { await attach(await want()); } catch (e2) { close(); } } }
    });
    await attach(stream);
    if (o.frame) { const loop = async () => { if (done) return; if (video.readyState >= 2 && !busy) { try { await o.frame(video, el); } catch (e) { console.error(e); } } if (!done) setTimeout(() => requestAnimationFrame(loop), o.every || 60); }; loop(); }
    return MxCam.on;
  },
  // Ohne Kamera: Bilder auswählen
  async files(o) { const l = await MxCam.pick(o.accept || 'image/*', !!o.multi); for (const f of l) await o.shot(f, null); if (o.close) o.close(l.length); return null; },
  pick(accept, many) {
    return new Promise((res) => {
      const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = !!many; i.style.display = 'none';
      i.addEventListener('change', () => { res([...i.files]); i.remove(); }); i.addEventListener('cancel', () => { res([]); i.remove(); }); document.body.appendChild(i); i.click();
    });
  },
  // Bild richtig herum laden und auf eine Kantenlänge verkleinern
  async canvas(blob, max = 2200) {
    let b; try { b = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { b = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild nicht lesbar')); i.src = URL.createObjectURL(blob); }); }
    const w = b.width, h = b.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close(); return c;
  },
};
if (Max.on()) { const back = App.handleBack; App.handleBack = function () { if (MxCam.on) { MxCam.on.close(); return true; } return back.apply(App, arguments); }; }
