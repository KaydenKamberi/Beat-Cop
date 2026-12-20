// Barcode scanning with the vendored ZXing library; a typed barcode always works as a fallback.
import { h, modal } from './dom.js';

let zxingLoading = null;
function loadZXing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  if (!zxingLoading) zxingLoading = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'vendor/zxing.min.js';
    s.onload = () => res(window.ZXing); s.onerror = () => rej(new Error('Scanner library failed to load'));
    document.head.append(s);
  });
  return zxingLoading;
}

// Opens the scanner; resolves with a barcode string (scanned or typed) or null.
export function scanBarcode() {
  return new Promise(resolve => {
    let reader = null, done = false;
    const status = h('p', { class: 'small muted', id: 'scan-status' }, 'Starting camera…');
    const video = h('video', { id: 'scan-video', playsinline: true, muted: true, autoplay: true });
    const input = h('input', { type: 'text', id: 'barcode-input', inputmode: 'numeric', placeholder: 'Type the barcode number', pattern: '[0-9]*' });
    const finish = code => { if (done) return; done = true; try { reader && reader.reset(); } catch {} m.close(); resolve(code); };
    const m = modal([
      h('h2', {}, 'Scan barcode'),
      h('div', { id: 'scanner' }, video), status,
      h('label', { class: 'field' }, h('span', {}, 'Or type the number under the barcode'), input),
      h('div', { class: 'grid2' },
        h('button', { class: 'btn', onclick: () => finish(null) }, 'Cancel'),
        h('button', { class: 'btn primary', id: 'barcode-go', onclick: () => { const v = input.value.replace(/\D/g, ''); if (v.length >= 6) finish(v); else status.textContent = 'Barcodes are 8–14 digits.'; } }, 'Look up')),
    ], { onClose: () => { if (!done) { done = true; try { reader && reader.reset(); } catch {} resolve(null); } } });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status.textContent = 'Camera not available here — type the number instead.'; video.remove(); return; }
    loadZXing().then(ZX => {
      if (done) return;
      reader = new ZX.BrowserMultiFormatReader();
      return reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video, (result) => {
        if (result) finish(result.getText());
      }).then(() => { status.textContent = 'Point the camera at the barcode.'; });
    }).catch(err => { status.textContent = 'Camera unavailable (' + (err && err.name || 'error') + '). Type the number instead.'; video.remove(); });
  });
}
