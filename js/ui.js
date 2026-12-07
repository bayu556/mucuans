/* UI helpers: sheet, page, toast, confirm, sound */
const MASCOT = (s = 44) => `<svg class="mascot" width="${s}" height="${s}" viewBox="0 0 64 64" style="width:${s}px;height:${s}px"><ellipse cx="32" cy="38" rx="22" ry="18" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="16" cy="22" r="7" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="48" cy="22" r="7" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="24" cy="36" r="2.4" fill="#1a1a1a"/><circle cx="40" cy="36" r="2.4" fill="#1a1a1a"/><ellipse cx="32" cy="43" rx="5" ry="3.4" fill="#f7a8d0" stroke="#1a1a1a" stroke-width="2"/></svg>`;
const layers = () => $('#layers');
let tt;
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 1800); }
function beep(f = 660) {
  if (!S.set.sound) return;
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(.08, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .15); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .15); } catch (e) { }
}
/* Sheet: returns {el, close}. opts: title, body(html), footer(html), onMount(el, api) */
function sheet({ title = '', body = '', footer = '', onMount, onClose }) {
  const L = document.createElement('div'); L.className = 'layer scrim';
  L.innerHTML = `<div class="sheet"><div class="grab"></div><div class="sh-h"><span class="sp">${title}</span><button class="x" data-close>✕</button></div><div class="sh-b">${body}</div>${footer ? `<div class="sh-f">${footer}</div>` : ''}</div>`;
  layers().appendChild(L);
  const api = { el: L, close() { L.remove(); onClose && onClose(); }, body: $('.sh-b', L) };
  L.addEventListener('mousedown', e => { if (e.target === L) api.close(); });
  L.addEventListener('click', e => { if (e.target.closest('[data-close]')) api.close(); });
  onMount && onMount(L, api);
  return api;
}
/* Page: full screen overlay */
function page({ title, sub = '', cls = 'lav', mascot = true, body = '', onMount }) {
  const L = document.createElement('div'); L.className = 'layer page';
  L.innerHTML = `<div class="hdr ${cls}"><button class="back" data-close>← Kembali</button><h1>${title}</h1><p>${sub}</p>${mascot ? MASCOT(46) : ''}</div><div class="pg-b">${body}</div>`;
  layers().appendChild(L);
  const api = { el: L, body: $('.pg-b', L), close() { L.remove(); refresh(); }, set(h) { $('.pg-b', L).innerHTML = h; } };
  L.addEventListener('click', e => { if (e.target.closest('[data-close]')) api.close(); });
  onMount && onMount(L, api);
  return api;
}
function ask(title, msg, okLabel = 'Ya', danger = false) {
  return new Promise(res => {
    const s = sheet({ title, body: `<p>${msg}</p>`, footer: `<button class="btn" data-close>Batal</button><button class="btn ${danger ? 'red' : 'pri'}" data-ok>${okLabel}</button>`, onClose: () => res(false) });
    $('[data-ok]', s.el).onclick = () => { s.el.remove(); res(true); };
  });
}
/* Money input: format thousand separators as user types */
function moneyInput(inp) {
  inp.addEventListener('input', () => { const n = num(inp.value); inp.value = n ? nf.format(n) : ''; });
}
const catChip = (c, on) => `<button class="chip ${on ? 'on' : ''}" data-cat="${c.id}">${c.e} ${esc(c.n)}</button>`;
const emptyBox = (e, t1, t2) => `<div class="empty"><div class="e">${e}</div><b>${t1}</b>${t2 || ''}</div>`;
function txRow(x, showDate = false) {
  const c = cat(x.cat), w = wallet(x.w), w2 = wallet(x.to);
  const ic = x.type === 'tr' ? '🔁' : (c ? c.e : '💸');
  const title = x.type === 'tr' ? `Transfer ke ${esc(w2 ? w2.n : '?')}` : esc(x.note || (c ? c.n : 'Transaksi'));
  const sub = `${x.type === 'tr' ? esc(w ? w.n : '') : esc((c ? c.n : '') + ' · ' + (w ? w.n : ''))}${showDate ? ' · ' + fmtDate(x.d) : ''}`;
  const sign = x.type === 'in' ? '+' : x.type === 'out' ? '-' : '';
  const cl = x.type === 'in' ? 'pos' : x.type === 'out' ? 'neg' : '';
  return `<div class="tx" data-tx="${x.id}"><div class="ic">${ic}</div><div class="sp"><div class="t1">${title}</div><div class="t2">${sub}</div></div><div class="am ${cl}">${sign}${fmt(x.amt, w ? w.cur : 'IDR')}</div></div>`;
}
