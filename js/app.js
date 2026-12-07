/* Main views & bootstrap */
let tab = 'home';
const F = { type: 'all', time: 'all', from: '', to: '', cat: 'all', wallet: 'all', q: '', asc: false, search: false };
const R = { mode: 'flow', per: 'month', month: ym(), q: 1, year: new Date().getFullYear(), from: today(), to: today(), wallet: 'all' };

function applyTheme() { document.documentElement.dataset.theme = S.set.theme === 'light' ? '' : S.set.theme; }
function drawNav() {
  const b = (id, e, l) => `<button data-nav="${id}" class="${tab === id ? 'on' : ''}"><span class="e">${e}</span>${t(l)}</button>`;
  $('#nav').innerHTML = b('home', '🏠', 'Home') + b('scan', '📷', 'Scan Struk') + '<button class="plus" data-nav="plus">+</button>' + b('tx', '🧾', 'Transaksi') + b('report', '📈', 'Report');
}
function refresh() { drawNav(); const v = VIEWS[tab]; $('#view').innerHTML = v(); (VIEWS[tab + '_m'] || (() => { }))(); }
function setTab(n) { tab = n; refresh(); $('#view').scrollTop = 0; }

/* ---------- HOME ---------- */
function weekChart() {
  const ws = weekStart(), days = [...Array(7)].map((_, i) => addDays(ws, i)), td = today();
  const vals = days.map(d => S.tx.filter(x => x.d === d && x.type === 'out').reduce((a, x) => a + x.amt, 0));
  const mx = Math.max(...vals), lab = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  if (!mx) return emptyBox('🍃', 'Belum ada pengeluaran minggu ini');
  return `<div class="bars">${vals.map((v, i) => `<div class="bc ${days[i] === td ? 'today' : ''}"><span class="small">${v ? (v >= 1e6 ? (v / 1e6).toFixed(1) + 'jt' : Math.round(v / 1e3) + 'rb') : ''}</span><div class="bar" style="height:${v / mx * 70}%"></div><span>${lab[i]}</span></div>`).join('')}</div><div class="small muted center" style="margin-top:6px">Total minggu ini ${fmt(vals.reduce((a, b) => a + b, 0))}</div>`;
}
const VIEWS = {
  home() {
    const left = Math.max(0, 3 - Math.floor((Date.now() - S.trialStart) / 864e5));
    const w0 = S.wallets[0], col = COLORS[w0.color][0];
    const last = [...S.tx].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
    const hide = S.set.hide;
    return `
    <div class="home-top" id="ht" style="background:${col}">
      ${left > 0 ? `<div class="trial">⏰ Free trial Premium berakhir ${left} hari lagi. <b style="text-decoration:underline">Upgrade</b></div>` : ''}
      <div class="hello"><div class="sp"><h1>${t('Halo')}, ${esc(S.name)}! 👋</h1><p>${t('Yuk cek uang kamu hari ini')}</p></div><button class="avatar" data-act="profile">${esc(S.name[0].toUpperCase())}</button></div>
      <div class="total"><div class="sp"><div class="lbl">TOTAL ASET ›</div><div class="amt">${hide ? 'Rp •••••' : fmt(totalAset())}</div></div><button class="iconbtn" data-act="eye">${hide ? '🙈' : '👁️'}</button><button class="iconbtn" data-act="totalaset">⚙️</button></div>
    </div>
    <div class="wallets" id="wl">${S.wallets.map(w => `<div class="wcard" data-wid="${w.id}" style="background:linear-gradient(135deg,${COLORS[w.color][0]},${COLORS[w.color][1]})"><div class="top"><span class="wname">${w.kind === 'cc' ? '💳' : '👛'} ${esc(w.n)}</span><span class="sp"></span><button class="iconbtn" style="width:28px;height:28px;font-size:12px" data-edit="${w.id}">✏️</button></div><div class="bal">${hide ? 'Rp •••••' : fmt(balance(w), w.cur)}</div><button class="det" data-det="${w.id}">Lihat Detail »</button></div>`).join('')}<button class="wadd" data-act="addw">＋ Tambah dompet</button></div>
    <div class="sec-t">${t('Yuk Catat!')}</div>
    <div class="catat"><button class="btn" data-new="in"><span class="dot" style="background:var(--green)">↙</span>${t('Pemasukan')}</button><button class="btn" data-new="out"><span class="dot" style="background:var(--red)">↗</span>${t('Pengeluaran')}</button><button class="btn" data-new="tr"><span class="dot" style="background:var(--blue)">⇄</span>${t('Transfer')}</button></div>
    <button class="quote" style="width:calc(100% - 28px);text-align:left" data-act="quote">${MASCOT(30)}<span class="sp">Kata-kata Mucuw hari ini</span>✉️</button>
    <div class="sec-t">${t('Features')}</div>
    <div class="feats"><button class="feat" data-act="cuan"><span class="em">📊</span>Cuan Performance</button><button class="feat" data-act="budget"><span class="em">🏋️</span>Budgeting Challenge</button><button class="feat" data-act="dream"><span class="em">💭</span>Dream Journey</button><button class="feat" data-act="couple"><span class="em">💞</span>Couple</button></div>
    <div class="card"><h3>${t('Pengeluaran Minggu Ini')}</h3>${weekChart()}</div>
    <div class="card"><div class="row"><h3 class="sp" style="margin:0">${t('Transaksi Terakhir')}</h3><button class="b" data-act="seeall">${t('Lihat Semua')} →</button></div>${last.length ? last.map(x => txRow(x, true)).join('') : emptyBox('📝', 'Belum ada transaksi nih!', 'Yuk mulai catat keuangan kamu')}</div>`;
  },
  home_m() {
    const wl = $('#wl'); if (!wl) return;
    wl.addEventListener('scroll', () => { const cards = $$('.wcard', wl); if (!cards.length) return; const c = wl.scrollLeft + wl.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((e, i) => { const m = Math.abs(e.offsetLeft + e.offsetWidth / 2 - c); if (m < d) { d = m; best = i; } }); const w = wallet(cards[best].dataset.wid); if (w) $('#ht').style.background = COLORS[w.color][0]; }, { passive: true });
  },

  /* ---------- TRANSAKSI ---------- */
  tx() {
    const list = filteredTx();
    const groups = {}; list.forEach(x => (groups[x.d] = groups[x.d] || []).push(x));
    const days = Object.keys(groups).sort((a, b) => F.asc ? a.localeCompare(b) : b.localeCompare(a));
    const sum = list.reduce((a, x) => { if (x.type === 'in') a.i += x.amt; else if (x.type === 'out') a.o += x.amt; return a; }, { i: 0, o: 0 });
    return `
    <div class="hdr blue" style="padding-bottom:12px"><div class="row"><label class="row sp" style="background:rgba(255,255,255,.55);border:var(--bd);border-radius:12px;padding:6px 10px">🔍<input id="q" style="border:0;background:none;outline:0;width:100%" placeholder="Search" value="${esc(F.q)}"></label>${MASCOT(36)}<button class="iconbtn" data-act="csv" title="Ekspor CSV">📄</button></div></div>
    <div class="card" style="margin-top:12px">
      <div class="chips">${[['all', 'Semua'], ['in', 'Pemasukan'], ['out', 'Pengeluaran'], ['tr', 'Transfer']].map(([k, l]) => `<button class="chip ${F.type === k ? 'on' : ''}" data-ft="${k}">${l}</button>`).join('')}</div>
      <label class="f" style="margin-top:6px">Filter Waktu</label>
      <div class="row"><select class="inp sp" id="ftime" style="margin:0"><option value="all">Semua waktu</option><option value="month">Bulan ini</option><option value="yday">Kemarin</option><option value="week">7 hari terakhir</option><option value="range">Pilih rentang waktu</option></select><button class="iconbtn" style="background:#fff" data-act="sort" title="Urutkan">⇅</button></div>
      <div class="grid2 ${F.time === 'range' ? '' : 'hide'}" style="margin-top:6px"><input class="inp" style="margin:0" type="date" id="ffrom" value="${F.from}"><input class="inp" style="margin:0" type="date" id="fto" value="${F.to}"></div>
      <label class="f">Filter Kategori</label>
      <div class="chips"><button class="chip ${F.cat === 'all' ? 'on' : ''}" data-fc="all">💰 Semua Kategori</button>${S.cats.filter(c => c.t === 'out' || c.t === 'in').map(c => `<button class="chip ${F.cat === c.id ? 'on' : ''}" data-fc="${c.id}">${c.e} ${esc(c.n)}${c.t === 'in' ? ' ↙' : ''}</button>`).join('')}</div>
      ${S.wallets.length > 1 ? `<label class="f">Dompet</label><div class="chips"><button class="chip ${F.wallet === 'all' ? 'on' : ''}" data-fw="all">Semua</button>${S.wallets.map(w => `<button class="chip ${F.wallet === w.id ? 'on' : ''}" data-fw="${w.id}">${esc(w.n)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card">${list.length ? `<div class="row small b" style="margin-bottom:4px"><span class="pos">+${fmt(sum.i)}</span><span class="sp"></span><span class="neg">-${fmt(sum.o)}</span></div>` + days.map(d => `<div class="dayh">${DAYS[new Date(d + 'T00:00:00').getDay()]}, ${fmtDate(d)}</div>${groups[d].map(x => txRow(x)).join('')}`).join('') : emptyBox('📪', 'Belum ada transaksi', '<p>Yuk mulai catat keuanganmu!</p><button class="btn pri" data-new="out" style="margin-top:8px">Tambah Transaksi</button>')}</div>
    <button class="fab" data-new="out">+</button>`;
  },
  tx_m() {
    const ft = $('#ftime'); if (ft) ft.value = F.time;
  },

  /* ---------- REPORT ---------- */
  report() {
    const [from, to] = reportRange(), r = sumTx(from, to, { w: R.wallet === 'all' ? null : R.wallet });
    const inRange = S.tx.filter(x => x.d >= from && x.d <= to && x.type !== 'tr' && (R.wallet === 'all' || x.w === R.wallet));
    const bycat = {}; inRange.filter(x => x.type === 'out').forEach(x => bycat[x.cat] = (bycat[x.cat] || 0) + x.amt);
    const cats = Object.entries(bycat).sort((a, b) => b[1] - a[1]);
    const totalOut = cats.reduce((a, c) => a + c[1], 0);
    const cnt = inRange.length, avg = inRange.filter(x => x.type === 'out').length ? Math.round(totalOut / inRange.filter(x => x.type === 'out').length) : 0, rate = r.i ? Math.round(r.net / r.i * 100) : 0;
    let ai;
    if (!cnt) ai = '📊 Belum ada transaksi atau target aktif untuk dompet/periode ini. Yuk mulai catat! 💪';
    else { const top = cats[0] && cat(cats[0][0]); ai = `📊 Periode ini kamu masuk ${fmt(r.i)} dan keluar ${fmt(r.o)}. ${r.net >= 0 ? `Sisa ${fmt(r.net)}, saving rate ${rate}% 🎉` : `Defisit ${fmt(-r.net)}, rem pengeluaran ya 🛑`}${top ? ` Terbesar di ${top.e} ${top.n} (${Math.round(cats[0][1] / totalOut * 100)}%).` : ''}`; }
    const per = (k, l) => `<button class="${R.per === k ? 'on' : ''}" data-rp="${k}" style="flex:1;padding:7px 2px;border-radius:10px;font-weight:700;font-size:12px;${R.per === k ? 'background:var(--ink);color:#fff' : ''}">${l}</button>`;
    const years = [0, 1, 2, 3].map(i => new Date().getFullYear() - i);
    let ctl = '';
    if (R.per === 'month') ctl = `<input type="month" class="inp" id="rm" value="${R.month}" style="margin:0">`;
    else if (R.per === 'q') ctl = `<div class="grid2"><select class="inp" id="rq" style="margin:0">${[1, 2, 3, 4].map(i => `<option value="${i}" ${R.q === i ? 'selected' : ''}>Kuartal ${i}</option>`).join('')}</select><select class="inp" id="ry" style="margin:0">${years.map(y => `<option ${R.year === y ? 'selected' : ''}>${y}</option>`).join('')}</select></div>`;
    else if (R.per === 'year') ctl = `<select class="inp" id="ry" style="margin:0">${years.map(y => `<option ${R.year === y ? 'selected' : ''}>${y}</option>`).join('')}</select>`;
    else ctl = `<div class="grid2"><input type="date" class="inp" id="rf" style="margin:0" value="${R.from}"><input type="date" class="inp" id="rt" style="margin:0" value="${R.to}"></div>`;
    const hdr = `<div class="hdr red" style="padding-bottom:12px"><h1>Report Bulanan</h1><p>Insight keuangan kamu dari Mucuw</p>${MASCOT(46)}
      <div class="chips" style="margin-top:8px"><button class="chip ${R.wallet === 'all' ? 'on' : ''}" data-rw="all">Semua</button>${S.wallets.map(w => `<button class="chip ${R.wallet === w.id ? 'on' : ''}" data-rw="${w.id}">${w.kind === 'cc' ? '💳' : '👛'} ${esc(w.n)}</button>`).join('')}</div>
      <div style="background:#fff;border:var(--bd);border-radius:14px;padding:8px;margin-top:4px"><div class="row" style="gap:2px">${per('month', 'Bulan')}${per('q', 'Kuartal')}${per('year', 'Tahun')}${per('custom', 'Custom')}</div><div class="row" style="margin-top:6px"><div class="sp">${ctl}</div><button class="btn sm" style="background:var(--ink);color:#fff" data-act="csvr">⬇ Export</button></div></div></div>
      <div class="tabs" style="margin-top:12px"><button class="${R.mode === 'flow' ? 'on' : ''}" data-rmode="flow">💵 Arus Kas</button><button class="${R.mode === 'wealth' ? 'on' : ''}" data-rmode="wealth">🪙 Kekayaan & Portofolio</button></div>`;
    if (R.mode === 'wealth') {
      const as = S.wallets.filter(w => w.cur === 'IDR').reduce((a, w) => a + balance(w), 0), inv = S.invest.reduce((a, x) => a + x.val, 0), pi = S.debts.filter(d => d.t === 'piutang').reduce((a, d) => a + d.amt - d.paid, 0), hu = S.debts.filter(d => d.t === 'hutang').reduce((a, d) => a + d.amt - d.paid, 0), dr = S.dreams.reduce((a, d) => a + d.saved, 0), net = as + inv + pi - hu;
      return hdr + `<div class="card"><h3>Net Worth</h3><div class="b" style="font-size:20px">${fmt(net)}</div><div class="hint">Dompet + investasi + piutang − hutang</div></div>
      <div class="card"><h3>Rincian</h3>${S.wallets.map(w => `<div class="stat"><span>${w.kind === 'cc' ? '💳' : '👛'} ${esc(w.n)}</span><b>${fmt(balance(w), w.cur)}</b></div>`).join('')}<div class="stat"><span>📈 Investasi</span><b>${fmt(inv)}</b></div><div class="stat"><span>🤝 Piutang</span><b class="pos">${fmt(pi)}</b></div><div class="stat"><span>📉 Hutang</span><b class="neg">-${fmt(hu)}</b></div><div class="stat"><span>🐷 Dana mimpi terkumpul</span><b>${fmt(dr)}</b></div></div>`;
    }
    return hdr + `<div class="sumbox"><div style="background:var(--green)">Pemasukan<b>${fmt(r.i)}</b></div><div style="background:var(--red)">Pengeluaran<b>${fmt(r.o)}</b></div><div style="background:var(--yellow)">Selisih<b>${fmt(r.net)}</b></div></div><div class="small muted center" style="margin-top:-4px">Selisih = Pemasukan − Pengeluaran</div>
    <div class="card" style="background:var(--pri)"><div class="row" style="align-items:flex-start">${MASCOT(40)}<div class="sp"><b>Mucuw AI Summary</b><div style="margin-top:3px">${ai}</div></div></div></div>
    <div class="card"><h3>Statistik</h3><div class="stat"><span>Total Transaksi</span><b>${cnt}</b></div><div class="stat"><span>Rata-rata Pengeluaran</span><b>${fmt(avg)}</b></div><div class="stat"><span>Saving Rate</span><b class="${rate < 0 ? 'neg' : ''}">${rate}%</b></div></div>
    <div class="card"><h3>Pengeluaran per kategori</h3>${cats.length ? cats.map(([id, v]) => { const c = cat(id), p = v / totalOut * 100; return `<div style="margin-bottom:8px"><div class="stat" style="padding:0 0 3px"><span>${c ? c.e + ' ' + esc(c.n) : '📦 Tanpa kategori'}</span><b>${fmt(v)} · ${Math.round(p)}%</b></div><div class="prog"><i style="width:${p}%;background:var(--pink)"></i></div></div>`; }).join('') : emptyBox('📭', 'Belum ada data', '<p>Belum ada transaksi di periode ini</p>')}</div>`;
  },
  report_m() { }
};

function filteredTx() {
  let l = [...S.tx]; const td = today();
  if (F.type !== 'all') l = l.filter(x => x.type === F.type);
  if (F.cat !== 'all') l = l.filter(x => x.cat === F.cat);
  if (F.wallet !== 'all') l = l.filter(x => x.w === F.wallet || x.to === F.wallet);
  if (F.time === 'month') { const [a, b] = monthRange(ym()); l = l.filter(x => x.d >= a && x.d <= b); }
  else if (F.time === 'yday') { const y = addDays(td, -1); l = l.filter(x => x.d === y); }
  else if (F.time === 'week') { const a = addDays(td, -6); l = l.filter(x => x.d >= a && x.d <= td); }
  else if (F.time === 'range') { if (F.from) l = l.filter(x => x.d >= F.from); if (F.to) l = l.filter(x => x.d <= F.to); }
  if (F.q) { const q = F.q.toLowerCase(); l = l.filter(x => (x.note || '').toLowerCase().includes(q) || ((cat(x.cat) || {}).n || '').toLowerCase().includes(q) || String(x.amt).includes(q.replace(/\D/g, '') || '§')); }
  return l.sort((a, b) => F.asc ? a.d.localeCompare(b.d) : b.d.localeCompare(a.d));
}
function reportRange() {
  if (R.per === 'month') return monthRange(R.month);
  if (R.per === 'q') { const m = (R.q - 1) * 3 + 1; return [`${R.year}-${pad(m)}-01`, monthRange(`${R.year}-${pad(m + 2)}`)[1]]; }
  if (R.per === 'year') return [`${R.year}-01-01`, `${R.year}-12-31`];
  return [R.from, R.to];
}
function downloadCSV(list, name) {
  const rows = [['Tanggal', 'Tipe', 'Kategori', 'Dompet', 'Ke dompet', 'Jumlah', 'Catatan']];
  list.forEach(x => rows.push([x.d, { in: 'Pemasukan', out: 'Pengeluaran', tr: 'Transfer' }[x.type], (cat(x.cat) || {}).n || '', (wallet(x.w) || {}).n || '', (wallet(x.to) || {}).n || '', x.amt, x.note || '']));
  const csv = '﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click(); toast('File diekspor');
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('.layer')) return; // sheet & page punya handler sendiri
  const g = (s) => e.target.closest(s);
  let el;
  if (el = g('[data-nav]')) { const n = el.dataset.nav; if (n === 'plus') openQuick(); else if (n === 'scan') openScan(); else setTab(n); return; }
  if (el = g('[data-new]')) return openTxForm({ type: el.dataset.new });
  if (el = g('[data-det]')) return openWalletDetail(el.dataset.det);
  if (el = g('[data-edit]')) return openWalletEditor(el.dataset.edit);
  if (el = g('[data-tx]')) return openTxForm({ id: el.dataset.tx });
  if (el = g('[data-act]')) {
    const a = el.dataset.act;
    ({
      profile: openProfile, totalaset: openTotalAset, addw: () => openWalletEditor(), quote: openQuote, cuan: openCuan, budget: openChallenges, dream: openDreams, couple: openCouple,
      seeall: () => setTab('tx'), eye: () => { S.set.hide = !S.set.hide; save(); refresh(); }, sort: () => { F.asc = !F.asc; refresh(); },
      csv: () => downloadCSV(filteredTx(), `mucuans-transaksi-${today()}.csv`), csvr: () => { const [a, b] = reportRange(); downloadCSV(S.tx.filter(x => x.d >= a && x.d <= b), `mucuans-report-${a}_${b}.csv`); }
    })[a](); return;
  }
  if (el = g('[data-ft]')) { F.type = el.dataset.ft; return refresh(); }
  if (el = g('[data-fc]')) { F.cat = el.dataset.fc; return refresh(); }
  if (el = g('[data-fw]')) { F.wallet = el.dataset.fw; return refresh(); }
  if (el = g('[data-rp]')) { R.per = el.dataset.rp; return refresh(); }
  if (el = g('[data-rw]')) { R.wallet = el.dataset.rw; return refresh(); }
  if (el = g('[data-rmode]')) { R.mode = el.dataset.rmode; return refresh(); }
});
document.addEventListener('change', e => {
  if (e.target.closest('.layer')) return;
  const id = e.target.id, v = e.target.value;
  if (id === 'ftime') { F.time = v; if (v === 'range' && !F.from) { F.from = addDays(today(), -6); F.to = today(); } refresh(); }
  else if (id === 'ffrom') { F.from = v; refresh(); } else if (id === 'fto') { F.to = v; refresh(); }
  else if (id === 'rm') { R.month = v || ym(); refresh(); } else if (id === 'rq') { R.q = +v; refresh(); } else if (id === 'ry') { R.year = +v; refresh(); }
  else if (id === 'rf') { R.from = v; refresh(); } else if (id === 'rt') { R.to = v; refresh(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { F.q = e.target.value; const pos = e.target.selectionStart; refresh(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }
});

/* ---------- lock & init ---------- */
function showLock() {
  if (!S.set.pin) return;
  let v = '';
  const L = document.createElement('div'); L.className = 'lock';
  L.innerHTML = `${MASCOT(80)}<b style="font-size:15px">Masukkan PIN</b><div class="dots">${'<i></i>'.repeat(4)}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div>`;
  document.body.appendChild(L);
  L.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    v = b.dataset.k === '⌫' ? v.slice(0, -1) : (v + b.dataset.k).slice(0, 4);
    $$('.dots i', L).forEach((d, i) => d.classList.toggle('f', i < v.length));
    if (v.length === 4) { if (v === S.set.pin) L.remove(); else { v = ''; setTimeout(() => $$('.dots i', L).forEach(d => d.classList.remove('f')), 150); toast('PIN salah'); } }
  });
}
load(); rollChallenges(); applyTheme(); showLock(); refresh();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
