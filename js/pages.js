/* Forms, sheets and sub-pages */

/* ---------- Transaksi ---------- */
function openTxForm(o = {}) {
  const ex = o.id ? S.tx.find(x => x.id === o.id) : null;
  let type = ex ? ex.type : (o.type || 'out');
  let catId = ex ? ex.cat : null;
  const wid = ex ? ex.w : (o.wallet || S.wallets[0].id);
  const walletOpts = (sel) => S.wallets.map(w => `<option value="${w.id}" ${w.id === sel ? 'selected' : ''}>${esc(w.n)}</option>`).join('');
  const s = sheet({
    title: ex ? 'Edit Transaksi' : 'Catat Transaksi',
    body: `
      <div class="seg" id="tp"><button data-t="in">Pemasukan</button><button data-t="out">Pengeluaran</button><button data-t="tr">Transfer</button></div>
      <label class="f">Jumlah<input class="inp" id="amt" inputmode="numeric" placeholder="Rp 0" value="${ex ? nf.format(ex.amt) : (o.amt ? nf.format(o.amt) : '')}"></label>
      <label class="f"><span id="wl">Dompet</span><select class="inp" id="w">${walletOpts(wid)}</select></label>
      <label class="f hide" id="towrap">Ke dompet<select class="inp" id="to">${walletOpts(ex && ex.to ? ex.to : (S.wallets.find(w => w.id !== wid) || {}).id)}</select></label>
      <div id="catwrap"><label class="f">Kategori</label><div class="chips" id="cats" style="flex-wrap:wrap;overflow:visible"></div></div>
      <label class="f">Catatan<input class="inp" id="note" placeholder="Contoh: makan siang" value="${esc(ex ? ex.note : (o.note || ''))}"></label>
      <label class="f">Tanggal<input class="inp" id="d" type="date" value="${ex ? ex.d : today()}"></label>
      ${o.img ? `<img src="${o.img}" alt="struk" style="width:100%;max-height:160px;object-fit:contain;margin-top:10px;border:var(--bd);border-radius:12px">` : ''}`,
    footer: `${ex ? '<button class="btn red" id="del" style="flex:0 0 auto">🗑</button>' : '<button class="btn" data-close>Batal</button>'}<button class="btn pink" id="ok">Simpan</button>`,
    onMount(L) {
      moneyInput($('#amt', L));
      const draw = () => {
        $$('#tp button', L).forEach(b => b.classList.toggle('on', b.dataset.t === type));
        $('#tp', L).className = 'seg ' + type;
        $('#towrap', L).classList.toggle('hide', type !== 'tr');
        $('#catwrap', L).classList.toggle('hide', type === 'tr');
        $('#wl', L).textContent = type === 'tr' ? 'Dari dompet' : 'Dompet';
        const list = S.cats.filter(c => c.t === type);
        if (!list.find(c => c.id === catId)) catId = list[0] && list[0].id;
        $('#cats', L).innerHTML = list.map(c => catChip(c, c.id === catId)).join('');
      };
      draw();
      L.addEventListener('click', e => {
        const b = e.target.closest('#tp button'); if (b) { type = b.dataset.t; draw(); }
        const c = e.target.closest('[data-cat]'); if (c) { catId = c.dataset.cat; draw(); }
      });
      $('#ok', L).onclick = () => {
        const amt = num($('#amt', L).value); if (!amt) return toast('Isi jumlahnya dulu ya');
        const w = $('#w', L).value, to = $('#to', L).value;
        if (type === 'tr' && w === to) return toast('Dompet asal & tujuan harus beda');
        const rec = { type, amt, w, to: type === 'tr' ? to : null, cat: type === 'tr' ? null : catId, note: $('#note', L).value.trim(), d: $('#d', L).value || today() };
        if (ex) Object.assign(ex, rec); else addTx(rec);
        save(); beep(); s.close(); refresh(); toast('Tersimpan ✔');
      };
      const del = $('#del', L);
      if (del) del.onclick = async () => { if (await ask('Hapus transaksi?', 'Transaksi ini akan dihapus permanen.', 'Hapus', true)) { S.tx = S.tx.filter(x => x.id !== ex.id); save(); s.close(); refresh(); toast('Dihapus'); } };
    }
  });
}

/* ---------- Dompet ---------- */
function openWalletEditor(id, kind = 'wallet') {
  const ex = id ? wallet(id) : null;
  const w = ex ? { ...ex } : { id: uid(), n: '', cur: 'IDR', color: 'blue', init: 0, count: true, kind };
  const KINDS = { wallet: 'Dompet Reguler', cc: 'CC / Paylater' };
  const s = sheet({
    title: ex ? 'Edit Aset' : (w.kind === 'cc' ? 'Tambah CC / Paylater' : 'Tambah Dompet'),
    body: `
      <div class="muted small">Tipe: ${KINDS[w.kind] || KINDS.wallet}. Saldo berubah otomatis saat catat pemasukan & pengeluaran.</div>
      <div class="row"><label class="f sp">Nama aset<input class="inp" id="n" value="${esc(w.n)}" placeholder="cth: BCA, GoPay, Tunai"></label>
      <label class="f" style="width:90px">Mata uang<select class="inp" id="cur"><option>IDR</option><option ${w.cur === 'USD' ? 'selected' : ''}>USD</option></select></label></div>
      <label class="f">Warna kartu</label>
      <div class="swatches" id="sw">${Object.keys(COLORS).map(k => `<button class="sw ${k === w.color ? 'on' : ''}" data-c="${k}" style="background:linear-gradient(135deg,${COLORS[k][0]},${COLORS[k][1]})"></button>`).join('')}</div>
      <div class="preview" id="pv"></div>
      <label class="f">Saldo awal (opsional)<input class="inp" id="init" inputmode="numeric" value="${w.init ? nf.format(w.init) : ''}" placeholder="0"></label>
      <div class="hint">Saldo awal sebelum kamu mulai catat transaksi.</div>
      <div class="row" style="margin-top:12px"><div class="sp"><div class="b">Hitung sebagai Total Aset</div><div class="hint" style="margin:0">Jika aktif, saldo masuk ke total kekayaan di beranda.</div></div><button class="switch ${w.count ? 'on' : ''}" id="cnt"></button></div>`,
    footer: `${ex && S.wallets.length > 1 ? '<button class="btn red" id="del" style="flex:0 0 auto">🗑</button>' : '<button class="btn" data-close>Batal</button>'}<button class="btn pink" id="ok">Simpan</button>`,
    onMount(L) {
      moneyInput($('#init', L));
      const pv = () => { const c = COLORS[w.color]; $('#pv', L).style.background = `linear-gradient(135deg,${c[0]},${c[1]})`; $('#pv', L).innerHTML = `<span>${esc($('#n', L).value || 'Nama aset')}</span><span style="font-size:17px">${fmt(num($('#init', L).value), $('#cur', L).value)}</span>`; };
      pv(); L.addEventListener('input', pv);
      L.addEventListener('click', e => {
        const c = e.target.closest('.sw'); if (c) { w.color = c.dataset.c; $$('.sw', L).forEach(x => x.classList.toggle('on', x === c)); pv(); }
        if (e.target.closest('#cnt')) { w.count = !w.count; $('#cnt', L).classList.toggle('on', w.count); }
      });
      $('#ok', L).onclick = () => {
        w.n = $('#n', L).value.trim(); if (!w.n) return toast('Nama aset belum diisi');
        w.cur = $('#cur', L).value; w.init = num($('#init', L).value);
        if (ex) Object.assign(ex, w); else S.wallets.push(w);
        save(); s.close(); refresh(); toast('Aset tersimpan ✔'); const lp = $('#assetlist'); if (lp) renderAssets();
      };
      const del = $('#del', L);
      if (del) del.onclick = async () => {
        if (await ask('Hapus aset?', `Aset "${esc(ex.n)}" dan semua transaksinya akan dihapus.`, 'Hapus', true)) {
          S.tx = S.tx.filter(x => x.w !== ex.id && x.to !== ex.id); S.wallets = S.wallets.filter(x => x.id !== ex.id); save(); s.close(); refresh();
          const lp = $('#assetlist'); if (lp) renderAssets();
        }
      };
    }
  });
}
function renderAssets() {
  const el = $('#assetlist'); if (!el) return;
  el.innerHTML = S.wallets.map(w => `<button class="menu-i" data-w="${w.id}"><span class="e" style="background:linear-gradient(135deg,${COLORS[w.color][0]},${COLORS[w.color][1]})">${w.kind === 'cc' ? '💳' : '👛'}</span><span class="sp"><b>${esc(w.n)}</b><small>${w.kind === 'cc' ? 'CC / Paylater' : 'Dompet'}${w.count ? '' : ' · tidak dihitung'}</small></span><b>${fmt(balance(w), w.cur)}</b></button>`).join('');
}
function openAssets() {
  sheet({
    title: 'Aset & Dompet', body: `<div id="assetlist"></div><div class="row" style="margin-top:10px"><button class="btn block" data-add="wallet">+ Dompet</button><button class="btn block" data-add="cc">+ CC / Paylater</button></div>`,
    onMount(L, api) {
      renderAssets();
      L.addEventListener('click', e => {
        const b = e.target.closest('[data-w]'); if (b) openWalletEditor(b.dataset.w);
        const a = e.target.closest('[data-add]'); if (a) openWalletEditor(null, a.dataset.add);
      });
    }
  });
}
function openWalletDetail(id) {
  const w = wallet(id); if (!w) return;
  const list = S.tx.filter(x => x.w === id || x.to === id).sort((a, b) => b.d.localeCompare(a.d) || 0).slice(0, 40);
  const s = sheet({
    title: `${esc(w.n)} · ${fmt(balance(w), w.cur)}`,
    body: `<div class="row" style="margin-bottom:8px"><button class="btn sm sp" data-a="edit">✏️ Edit aset</button><button class="btn sm sp" data-a="tr">🔁 Pindah saldo</button></div>${list.length ? list.map(x => txRow(x, true)).join('') : emptyBox('📝', 'Belum ada transaksi')}`,
    onMount(L) {
      L.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'), r = e.target.closest('[data-tx]');
        if (a && a.dataset.a === 'edit') { s.close(); openWalletEditor(id); }
        if (a && a.dataset.a === 'tr') { s.close(); openTxForm({ type: 'tr', wallet: id }); }
        if (r) { s.close(); openTxForm({ id: r.dataset.tx }); }
      });
    }
  });
}
function openTotalAset() {
  const s = sheet({
    title: 'Total aset di beranda', body: `<div style="font-size:20px;font-weight:800">${fmt(totalAset())}</div><div class="muted small">Pilih dompet mana yang dihitung di total ini.</div><div style="margin-top:8px">${S.wallets.map(w => `<div class="row" style="padding:8px 0;border-bottom:1px solid #eee"><span class="sp b">${esc(w.n)}</span><span class="small muted">${fmt(balance(w), w.cur)}</span><button class="switch ${w.count ? 'on' : ''}" data-sw="${w.id}"></button></div>`).join('')}</div><div class="hint" style="margin-top:10px">Hanya dompet bermata uang IDR yang dijumlahkan.</div>`,
    onMount(L) { L.addEventListener('click', e => { const b = e.target.closest('[data-sw]'); if (b) { const w = wallet(b.dataset.sw); w.count = !w.count; save(); b.classList.toggle('on', w.count); $('.sh-b div', L).textContent = fmt(totalAset()); refresh(); } }); }
  });
}

/* ---------- Quick actions ---------- */
function openQuick() {
  const s = sheet({
    title: 'Quick Actions',
    body: `<div class="qgrid">
      <button class="chip" data-q="aset">👛 Lihat aset</button><button class="chip" data-q="addw">＋ Dompet</button>
      <button class="chip" data-q="tr">🔁 Pindah Saldo</button><button class="chip" data-q="cats">🏷️ Kelola Kategori</button>
      <button class="chip" data-q="dream">🐷 Nabung</button><button class="chip" data-q="cc">💳 CC / Paylater</button>
      <button class="chip" data-q="debt">🤝 Hutang & Piutang</button><button class="chip" data-q="budget">🎯 Budget & Mimpi</button>
      <button class="chip" data-q="invest">📈 Investasi</button><button class="chip" data-q="scan">📸 Scan Struk</button></div>
      <div class="quote" style="margin:14px 0 0" data-q="quote">${MASCOT(28)}<span class="sp">Kata-kata Mucuw hari ini</span>✉️</div>`,
    onMount(L) {
      L.addEventListener('click', e => {
        const b = e.target.closest('[data-q]'); if (!b) return; s.close();
        ({ aset: openAssets, addw: () => openWalletEditor(), tr: () => openTxForm({ type: 'tr' }), cats: openCategories, dream: openDreams, cc: () => openWalletEditor(null, 'cc'), debt: openDebts, budget: openChallenges, invest: openInvest, scan: openScan, quote: openQuote })[b.dataset.q]();
      });
    }
  });
}
const QUOTES = ['Dompet tipis bukan akhir dunia, yang penting catatanmu tebal. 📒', 'Satu gorengan sehari = satu hari libur setahun. Hitung lagi ya. 😆', 'Nabung dulu, baru jajan. Bukan jajan dulu, baru nyesel.', 'Gaji itu tamu. Datang dicatat, pergi juga dicatat. 🧾', 'Kecil-kecil dicatat, lama-lama jadi mimpi yang kebeli. ✨', 'Diskon 50% tetap pengeluaran, lho. 🛍️', 'Rajin pangkal kaya, catat pangkal tenang.'];
function openQuote() { sheet({ title: 'Kata-kata Mucuw', body: `<div class="center" style="padding:10px 0">${MASCOT(70)}<p class="b" style="font-size:14px;margin-top:8px">${QUOTES[new Date().getDate() % QUOTES.length]}</p></div>` }); }

/* ---------- Kategori ---------- */
function openCategories() {
  let tp = 'out';
  const pg = page({
    title: 'Kelola Kategori', sub: 'Atur kategori pemasukan & pengeluaran', cls: 'yel',
    body: '<div class="card"><div class="seg" id="ct"><button data-t="out">Pengeluaran</button><button data-t="in">Pemasukan</button></div><div id="cl" style="margin-top:8px"></div></div><div class="card"><h3>Tambah kategori</h3><div class="row"><input class="inp" id="ce" style="width:56px;margin:0;text-align:center" value="🏷️" maxlength="4"><input class="inp" id="cn" style="margin:0" placeholder="Nama kategori"><button class="btn pri" id="ca">Tambah</button></div></div>',
    onMount(L) {
      const draw = () => {
        $$('#ct button', L).forEach(b => b.classList.toggle('on', b.dataset.t === tp)); $('#ct', L).className = 'seg ' + tp;
        $('#cl', L).innerHTML = S.cats.filter(c => c.t === tp).map(c => `<div class="row" style="padding:7px 0;border-bottom:1px dashed #cfc7b2"><span style="font-size:18px">${c.e}</span><span class="sp b">${esc(c.n)}</span><button class="btn sm" data-del="${c.id}">Hapus</button></div>`).join('');
      };
      draw();
      L.addEventListener('click', async e => {
        const t = e.target.closest('#ct button'); if (t) { tp = t.dataset.t; draw(); }
        const d = e.target.closest('[data-del]');
        if (d) { if (S.cats.filter(c => c.t === tp).length < 2) return toast('Sisakan minimal 1 kategori'); if (await ask('Hapus kategori?', 'Transaksi lama tetap tersimpan tanpa kategori.', 'Hapus', true)) { S.cats = S.cats.filter(c => c.id !== d.dataset.del); save(); draw(); } }
        if (e.target.closest('#ca')) { const n = $('#cn', L).value.trim(); if (!n) return toast('Isi nama kategori'); S.cats.push({ id: uid(), n, e: $('#ce', L).value || '🏷️', t: tp }); save(); $('#cn', L).value = ''; draw(); toast('Kategori ditambah'); }
      });
    }
  });
}

/* ---------- Cuan Performance ---------- */
function openCuan() {
  let key = ym();
  const pg = page({
    title: 'Cuan Performance', sub: 'Bandingin performa finansialmu tiap bulan', cls: 'red',
    body: `<div class="card"><h3>📅 Pilih Bulan & Tahun</h3><div class="grid2"><label class="f" style="margin:0">Bulan<select class="inp" id="m">${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></label><label class="f" style="margin:0">Tahun<select class="inp" id="y">${[0, 1, 2, 3].map(i => { const y = new Date().getFullYear() - i; return `<option>${y}</option>`; }).join('')}</select></label></div></div><div id="cbody"></div>`,
    onMount(L) {
      const now = new Date(); $('#m', L).value = now.getMonth() + 1;
      const draw = () => {
        const [f, t] = monthRange(key), r = sumTx(f, t), g = S.goals[key] || {};
        const bar = (v, max, inv) => { const p = max ? Math.min(100, v / max * 100) : 0; return `<div class="prog ${inv && p >= 100 ? 'bad' : inv && p > 80 ? 'warn' : ''}"><i style="width:${p}%"></i></div>`; };
        const hist = []; for (let i = 5; i >= 0; i--) { const d = new Date(+key.slice(0, 4), +key.slice(5) - 1 - i, 1); const k = ym(d), [a, b] = monthRange(k); hist.push({ k, m: MONTHS[d.getMonth()].slice(0, 3), ...sumTx(a, b) }); }
        const mx = Math.max(1, ...hist.map(h => Math.max(h.i, h.o)));
        $('#cbody', L).innerHTML = `
          <div class="card"><h3>🎯 Set Goal Bulanan</h3>
            <label class="f" style="margin-top:0">Berapa income ideal versimu bulan ini?<input class="inp" id="gi" inputmode="numeric" placeholder="Rp 0" value="${g.income ? nf.format(g.income) : ''}"></label>
            <label class="f">Batas pengeluaranmu<input class="inp" id="gl" inputmode="numeric" placeholder="Rp 0" value="${g.limit ? nf.format(g.limit) : ''}"></label>
            <label class="f">Target nabung kamu<input class="inp" id="gs" inputmode="numeric" placeholder="Rp 0" value="${g.save ? nf.format(g.save) : ''}"></label>
            <button class="btn pri block" id="gsave" style="margin-top:12px">Simpan Target</button></div>
          <div class="card"><h3>Progress bulan ini</h3>
            <div class="stat"><span>Pemasukan</span><b>${fmt(r.i)} ${g.income ? `/ ${fmt(g.income)}` : ''}</b></div>${bar(r.i, g.income)}
            <div class="stat" style="margin-top:8px"><span>Pengeluaran</span><b>${fmt(r.o)} ${g.limit ? `/ ${fmt(g.limit)}` : ''}</b></div>${bar(r.o, g.limit, true)}
            <div class="stat" style="margin-top:8px"><span>Tabungan (selisih)</span><b class="${r.net < 0 ? 'neg' : 'pos'}">${fmt(r.net)} ${g.save ? `/ ${fmt(g.save)}` : ''}</b></div>${bar(Math.max(0, r.net), g.save)}
            ${g.limit && r.o > g.limit ? '<div class="hint neg" style="margin-top:8px">Pengeluaran sudah melewati batas. Rem dulu ya 🛑</div>' : ''}</div>
          <div class="card"><h3>6 bulan terakhir</h3><div class="bars">${hist.map(h => `<div class="bc ${h.k === key ? 'today' : ''}"><div class="row" style="align-items:flex-end;height:80px;gap:2px"><div class="bar in" style="height:${h.i / mx * 100}%;width:10px"></div><div class="bar" style="height:${h.o / mx * 100}%;width:10px"></div></div><span>${h.m}</span></div>`).join('')}</div><div class="small muted center" style="margin-top:6px">🟩 Pemasukan · 🟥 Pengeluaran</div></div>`;
        const ids = ['gi', 'gl', 'gs']; ids.forEach(i => moneyInput($('#' + i, L)));
      };
      draw();
      L.addEventListener('change', e => { if (e.target.id === 'm' || e.target.id === 'y') { key = `${$('#y', L).value}-${pad($('#m', L).value)}`; draw(); } });
      L.addEventListener('click', e => { if (e.target.closest('#gsave')) { S.goals[key] = { income: num($('#gi', L).value), limit: num($('#gl', L).value), save: num($('#gs', L).value) }; save(); toast('Target tersimpan ✔'); beep(); draw(); } });
    }
  });
}

/* ---------- Budgeting Challenge ---------- */
function openChallenges() {
  const pg = page({
    title: 'Budgeting Challenge', sub: 'Uji kemampuan kamu ngatur uang dalam hitungan minggu dan bulan!', cls: 'yel', body: '<div id="chl"></div>',
    onMount(L) {
      const draw = () => {
        rollChallenges();
        $('#chl', L).innerHTML = `<div class="card" style="background:linear-gradient(135deg,var(--pink),var(--pri))"><div class="row">${MASCOT(52)}<div class="sp"><div class="b" style="font-size:13px">Lets play: bisa nggak kamu tahan pengeluaran minggu ini?</div><div class="small">Tentukan limit pengeluaran untuk kategori yang suka bikin kamu bocor.</div></div></div><button class="btn block" data-new style="margin-top:10px">＋ Gas! Bikin Challenge</button></div>` +
          (S.challenges.length ? S.challenges.map(c => {
            const sp = challengeSpent(c), p = Math.min(100, sp / c.limit * 100), left = c.limit - sp, cs = c.cats.map(i => cat(i)).filter(Boolean).map(x => x.e).join(' ') || '🌍 Semua';
            const days = Math.max(0, Math.round((new Date(c.end) - new Date(today())) / 864e5) + 1);
            return `<div class="card"><div class="row"><b class="sp">${esc(c.name || 'Challenge')}</b><span class="chip" style="padding:2px 8px;font-size:10px">${days} hari lagi</span><button class="x" data-rm="${c.id}">✕</button></div><div class="small muted" style="margin:2px 0 8px">${cs} · ${fmtDate(c.start)} – ${fmtDate(c.end)}</div><div class="prog ${p >= 100 ? 'bad' : p > 75 ? 'warn' : ''}"><i style="width:${p}%"></i></div><div class="stat"><span>${fmt(sp)} terpakai</span><b class="${left < 0 ? 'neg' : 'pos'}">${left < 0 ? 'Lewat ' + fmt(-left) : 'Sisa ' + fmt(left)}</b></div></div>`;
          }).join('') : `<div class="center" style="padding:20px">${MASCOT(90)}<p class="b" style="margin-top:6px;font-size:14px">Belum mulai apa-apa nih 😶</p><p class="muted">Yuk buat challenge pertama kamu!</p><button class="btn pink" data-new style="margin-top:10px">Buat Challenge Pertama</button></div>`);
      };
      draw();
      L.addEventListener('click', async e => {
        if (e.target.closest('[data-new]')) openChallengeForm(draw);
        const r = e.target.closest('[data-rm]'); if (r && await ask('Hapus challenge?', 'Challenge ini akan dihapus.', 'Hapus', true)) { S.challenges = S.challenges.filter(c => c.id !== r.dataset.rm); save(); draw(); }
      });
    }
  });
}
function openChallengeForm(done) {
  let sel = new Set(), dur = 7;
  const s = sheet({
    title: 'Buat Challenge Baru',
    body: `<div class="muted small">Pilih kategori yang mau kamu kontrol (boleh lebih dari satu).</div><div class="chips" id="cc" style="flex-wrap:wrap;overflow:visible;margin-top:6px">${S.cats.filter(c => c.t === 'out').map(c => catChip(c, false)).join('')}</div>
    <label class="f">Nama challenge (opsional)<input class="inp" id="nm" placeholder="cth: Puasa jajan"></label>
    <label class="f">Sumber transaksi<select class="inp" id="wl"><option value="">🌍 Semua wallet</option>${S.wallets.map(w => `<option value="${w.id}">${esc(w.n)}</option>`).join('')}</select></label>
    <label class="f">Durasi</label><div class="seg" id="du"><button data-d="7" class="on">Weekly · 7 hari</button><button data-d="30">Monthly · 30 hari</button><button data-d="0">Kustom</button></div>
    <div class="grid2 hide" id="cu"><label class="f">Mulai<input class="inp" type="date" id="st" value="${today()}"></label><label class="f">Selesai<input class="inp" type="date" id="en" value="${addDays(today(), 6)}"></label></div>
    <label class="f">Limit budget<input class="inp" id="lm" inputmode="numeric" placeholder="Rp 100.000"></label>
    <div class="row" style="margin-top:12px"><div class="sp"><div class="b">Ulangi otomatis</div><div class="hint" style="margin:0">Challenge mulai lagi setelah periode habis.</div></div><button class="switch on" id="rp"></button></div>`,
    footer: '<button class="btn" data-close>Batal</button><button class="btn pink" id="ok">Buat Challenge</button>',
    onMount(L) {
      moneyInput($('#lm', L)); let rep = true;
      L.addEventListener('click', e => {
        const c = e.target.closest('[data-cat]'); if (c) { const id = c.dataset.cat; sel.has(id) ? sel.delete(id) : sel.add(id); c.classList.toggle('on'); }
        const d = e.target.closest('#du button'); if (d) { dur = +d.dataset.d; $$('#du button', L).forEach(b => b.classList.toggle('on', b === d)); $('#cu', L).classList.toggle('hide', dur !== 0); }
        if (e.target.closest('#rp')) { rep = !rep; $('#rp', L).classList.toggle('on', rep); }
      });
      $('#ok', L).onclick = () => {
        const lm = num($('#lm', L).value); if (!lm) return toast('Isi limit budget');
        let st = today(), en = addDays(st, dur - 1);
        if (!dur) { st = $('#st', L).value; en = $('#en', L).value; if (!st || !en || en < st) return toast('Tanggal tidak valid'); }
        S.challenges.push({ id: uid(), name: $('#nm', L).value.trim(), cats: [...sel], wallet: $('#wl', L).value, start: st, end: en, limit: lm, repeat: rep && dur > 0 });
        save(); s.close(); done && done(); toast('Challenge dimulai 💪');
      };
    }
  });
}

/* ---------- Dream Journey & Nabung ---------- */
function openDreams() {
  page({
    title: 'Dream Journey', sub: 'Wujudin mimpimu bareng Mucuw! ✨', cls: 'lav', body: '<div id="dl"></div><div class="center" style="margin:16px"><button class="btn pri" data-new>✨ Tulis Mimpimu</button></div>',
    onMount(L) {
      const draw = () => {
        $('#dl', L).innerHTML = S.dreams.length ? S.dreams.map(d => { const p = Math.min(100, d.saved / d.target * 100); return `<div class="card"><div class="row"><span style="font-size:24px">${d.e}</span><div class="sp"><b>${esc(d.n)}</b><div class="small muted">Target ${fmt(d.target)}</div></div><b>${Math.round(p)}%</b></div><div class="prog" style="margin:8px 0"><i style="width:${p}%"></i></div><div class="row"><span class="small sp">Terkumpul ${fmt(d.saved)}</span><button class="btn sm green" data-sv="${d.id}">+ Nabung</button><button class="x" data-rm="${d.id}">✕</button></div></div>`; }).join('') : `<div class="empty" style="padding:50px 20px"><div class="e">✨</div><b>Belum ada mimpi!</b>Ketuk tombol di bawah untuk membuat mimpi pertamamu</div>`;
      };
      draw();
      L.addEventListener('click', async e => {
        if (e.target.closest('[data-new]')) {
          const s = sheet({ title: 'Mimpi baru', body: '<label class="f" style="margin-top:0">Mimpimu<input class="inp" id="dn" placeholder="cth: Liburan ke Bali"></label><label class="f">Ikon<input class="inp" id="de" value="🏝️" maxlength="4"></label><label class="f">Target dana<input class="inp" id="dt" inputmode="numeric" placeholder="Rp 0"></label>', footer: '<button class="btn" data-close>Batal</button><button class="btn pink" id="ok">Simpan</button>', onMount(M) { moneyInput($('#dt', M)); $('#ok', M).onclick = () => { const n = $('#dn', M).value.trim(), t = num($('#dt', M).value); if (!n || !t) return toast('Isi nama & target'); S.dreams.push({ id: uid(), n, e: $('#de', M).value || '✨', target: t, saved: 0 }); save(); s.close(); draw(); toast('Mimpi ditambahkan ✨'); }; } });
        }
        const v = e.target.closest('[data-sv]');
        if (v) {
          const d = S.dreams.find(x => x.id === v.dataset.sv);
          const s = sheet({ title: `Nabung untuk ${esc(d.n)}`, body: `<label class="f" style="margin-top:0">Jumlah<input class="inp" id="a" inputmode="numeric" placeholder="Rp 0"></label><label class="f">Ambil dari dompet<select class="inp" id="w">${S.wallets.map(w => `<option value="${w.id}">${esc(w.n)} (${fmt(balance(w), w.cur)})</option>`).join('')}</select></label><div class="hint">Dicatat sebagai pengeluaran kategori Tabungan.</div>`, footer: '<button class="btn" data-close>Batal</button><button class="btn green" id="ok">Nabung</button>', onMount(M) { moneyInput($('#a', M)); $('#ok', M).onclick = () => { const a = num($('#a', M).value); if (!a) return toast('Isi jumlah'); d.saved += a; const tab = S.cats.find(c => c.n === 'Tabungan') || S.cats.find(c => c.t === 'out'); addTx({ type: 'out', amt: a, w: $('#w', M).value, to: null, cat: tab.id, note: 'Nabung: ' + d.n, d: today() }); save(); s.close(); draw(); beep(880); toast('Mantap, nabung masuk 🐷'); }; } });
        }
        const r = e.target.closest('[data-rm]'); if (r && await ask('Hapus mimpi?', 'Data mimpi ini akan dihapus (transaksi nabung tetap ada).', 'Hapus', true)) { S.dreams = S.dreams.filter(x => x.id !== r.dataset.rm); save(); draw(); }
      });
    }
  });
}

/* ---------- Couple ---------- */
function openCouple() {
  page({
    title: 'Couple Spending <span class="chip" style="font-size:9px;padding:1px 7px">BETA</span>', sub: '', cls: 'lav', mascot: false,
    body: `<div class="card center" style="padding:20px 14px"><div style="font-size:50px">💞</div><h3 style="font-size:15px;margin:6px 0">Connect dengan <span style="color:var(--pink)">Bestie</span> Kamu</h3><p class="muted">Track pengeluaran bareng dan share budget challenge dengan pasangan kamu.</p><button class="btn pri block" id="lk" style="margin-top:12px">Buat Link Undangan</button><div id="lkr"></div>
    <div style="background:#eaf3ff;border:1.5px solid var(--blue);border-radius:12px;padding:10px;text-align:left;margin-top:12px"><b>Cara kerja:</b><ol style="margin:4px 0 0;padding-left:18px"><li>Klik "Buat Link Undangan" untuk generate link</li><li>Bagikan link ke pasangan kamu via WhatsApp, IG, atau platform lainnya</li><li>Setelah mereka klik link dan accept, kalian bisa lihat pengeluaran satu sama lain</li></ol></div>
    <p class="hint">Catatan: versi ini belum punya server, jadi link hanya bisa membagikan ringkasan bulan ini (tanpa sinkronisasi live).</p></div>`,
    onMount(L) {
      $('#lk', L).onclick = () => {
        const r = sumTx(...monthRange(ym())); const txt = `Ringkasan keuangan ${MONTHS[new Date().getMonth()]} dari ${S.name} (Mucuans)\nPemasukan: ${fmt(r.i)}\nPengeluaran: ${fmt(r.o)}\nSelisih: ${fmt(r.net)}`;
        $('#lkr', L).innerHTML = `<textarea class="inp" readonly style="margin-top:10px;min-height:90px">${esc(txt)}</textarea><div class="row" style="margin-top:8px"><button class="btn sm sp" id="cp">Salin</button><a class="btn sm sp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Kirim WhatsApp</a></div>`;
        $('#cp', L).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('Tersalin'), () => toast('Salin manual ya')); };
      };
    }
  });
}

/* ---------- Hutang & Piutang ---------- */
function openDebts() {
  let tp = 'hutang';
  page({
    title: 'Hutang & Piutang', sub: 'Catat siapa pinjam dan siapa meminjamkan', cls: 'blue', body: '<div class="card"><div class="seg" id="dt"><button data-t="hutang">Hutang (aku pinjam)</button><button data-t="piutang">Piutang (dipinjam)</button></div><div id="dl" style="margin-top:8px"></div></div><div class="card"><h3>Tambah</h3><div class="grid2"><input class="inp" id="who" style="margin:0" placeholder="Nama"><input class="inp" id="am" style="margin:0" inputmode="numeric" placeholder="Rp 0"></div><label class="f">Jatuh tempo (opsional)<input class="inp" type="date" id="du"></label><button class="btn pri block" id="add" style="margin-top:10px">Tambah</button></div>',
    onMount(L) {
      moneyInput($('#am', L));
      const draw = () => {
        $$('#dt button', L).forEach(b => b.classList.toggle('on', b.dataset.t === tp));
        const l = S.debts.filter(d => d.t === tp), tot = l.reduce((a, d) => a + d.amt - d.paid, 0);
        $('#dl', L).innerHTML = (l.length ? l.map(d => `<div class="row" style="padding:8px 0;border-bottom:1px dashed #cfc7b2"><div class="sp"><b>${esc(d.who)}</b><div class="small muted">${d.due ? 'Tempo ' + fmtDate(d.due) : 'Tanpa tempo'} · dibayar ${fmt(d.paid)}</div></div><b>${fmt(d.amt - d.paid)}</b><button class="btn sm green" data-pay="${d.id}">Bayar</button><button class="x" data-rm="${d.id}">✕</button></div>`).join('') : emptyBox('🤝', 'Belum ada catatan')) + `<div class="stat b" style="margin-top:6px"><span>Total sisa</span><span>${fmt(tot)}</span></div>`;
      };
      draw();
      L.addEventListener('click', async e => {
        const t = e.target.closest('#dt button'); if (t) { tp = t.dataset.t; draw(); }
        if (e.target.closest('#add')) { const who = $('#who', L).value.trim(), amt = num($('#am', L).value); if (!who || !amt) return toast('Isi nama & jumlah'); S.debts.push({ id: uid(), t: tp, who, amt, paid: 0, due: $('#du', L).value }); save(); $('#who', L).value = $('#am', L).value = ''; draw(); toast('Ditambahkan'); }
        const p = e.target.closest('[data-pay]');
        if (p) { const d = S.debts.find(x => x.id === p.dataset.pay), s = sheet({ title: 'Catat pembayaran', body: `<label class="f" style="margin-top:0">Jumlah (sisa ${fmt(d.amt - d.paid)})<input class="inp" id="a" inputmode="numeric"></label>`, footer: '<button class="btn" data-close>Batal</button><button class="btn green" id="ok">Simpan</button>', onMount(M) { moneyInput($('#a', M)); $('#ok', M).onclick = () => { const a = Math.min(num($('#a', M).value), d.amt - d.paid); if (!a) return toast('Isi jumlah'); d.paid += a; save(); s.close(); draw(); toast('Pembayaran dicatat'); }; } }); }
        const r = e.target.closest('[data-rm]'); if (r && await ask('Hapus catatan?', 'Catatan ini akan dihapus.', 'Hapus', true)) { S.debts = S.debts.filter(x => x.id !== r.dataset.rm); save(); draw(); }
      });
    }
  });
}

/* ---------- Investasi ---------- */
function openInvest() {
  page({
    title: 'Investasi', sub: 'Pantau nilai portofoliomu (input manual)', cls: 'red', body: '<div class="card" id="iv"></div><div class="card"><h3>Tambah aset investasi</h3><input class="inp" id="n" style="margin-top:0" placeholder="Nama (Reksadana, Saham BBCA, Emas)"><div class="grid2"><label class="f">Modal<input class="inp" id="c" inputmode="numeric" placeholder="Rp 0"></label><label class="f">Nilai sekarang<input class="inp" id="v" inputmode="numeric" placeholder="Rp 0"></label></div><button class="btn pri block" id="add" style="margin-top:10px">Tambah</button></div>',
    onMount(L) {
      moneyInput($('#c', L)); moneyInput($('#v', L));
      const draw = () => {
        const c = S.invest.reduce((a, x) => a + x.cost, 0), v = S.invest.reduce((a, x) => a + x.val, 0), g = v - c;
        $('#iv', L).innerHTML = `<div class="b" style="font-size:18px">${fmt(v)}</div><div class="small ${g < 0 ? 'neg' : 'pos'}">${g >= 0 ? '▲' : '▼'} ${fmt(g)} (${c ? (g / c * 100).toFixed(1) : 0}%) dari modal ${fmt(c)}</div>` + (S.invest.length ? S.invest.map(x => { const gg = x.val - x.cost; return `<div class="row" style="padding:8px 0;border-top:1px dashed #cfc7b2;margin-top:6px"><div class="sp"><b>${esc(x.n)}</b><div class="small muted">Modal ${fmt(x.cost)}</div></div><div style="text-align:right"><b>${fmt(x.val)}</b><div class="small ${gg < 0 ? 'neg' : 'pos'}">${gg >= 0 ? '+' : ''}${fmt(gg)}</div></div><button class="btn sm" data-up="${x.id}">✏️</button><button class="x" data-rm="${x.id}">✕</button></div>`; }).join('') : emptyBox('📈', 'Belum ada investasi'));
      };
      draw();
      L.addEventListener('click', async e => {
        if (e.target.closest('#add')) { const n = $('#n', L).value.trim(), c = num($('#c', L).value), v = num($('#v', L).value) || c; if (!n || !c) return toast('Isi nama & modal'); S.invest.push({ id: uid(), n, cost: c, val: v }); save(); ['n', 'c', 'v'].forEach(i => $('#' + i, L).value = ''); draw(); toast('Ditambahkan'); }
        const u = e.target.closest('[data-up]'); if (u) { const x = S.invest.find(i => i.id === u.dataset.up), s = sheet({ title: `Update nilai ${esc(x.n)}`, body: `<label class="f" style="margin-top:0">Nilai sekarang<input class="inp" id="a" inputmode="numeric" value="${nf.format(x.val)}"></label>`, footer: '<button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Simpan</button>', onMount(M) { moneyInput($('#a', M)); $('#ok', M).onclick = () => { x.val = num($('#a', M).value); save(); s.close(); draw(); }; } }); }
        const r = e.target.closest('[data-rm]'); if (r && await ask('Hapus?', 'Aset investasi ini akan dihapus.', 'Hapus', true)) { S.invest = S.invest.filter(x => x.id !== r.dataset.rm); save(); draw(); }
      });
    }
  });
}

/* ---------- Scan Struk ---------- */
function openScan() {
  const s = sheet({
    title: '📸 Scan Struk',
    body: `<div class="b" style="margin-bottom:4px">📝 Tips:</div><ul class="muted" style="margin:0 0 12px;padding-left:18px"><li>Pastikan foto jelas dan tidak blur</li><li>Total harga terlihat jelas</li><li>Pencahayaan cukup</li><li>Mendukung gambar</li></ul>
    <button class="btn pink block" data-f="cam">📷 Ambil Foto</button><div class="row" style="margin-top:8px"><button class="btn block" data-f="img">🖼️ Pilih Gambar</button></div>
    <p class="hint">Foto struk ditampilkan di form transaksi sebagai pengingat; isi total & kategori secara manual (belum ada pembacaan otomatis/OCR).</p>
    <input type="file" accept="image/*" capture="environment" id="fc" class="hide"><input type="file" accept="image/*" id="fi" class="hide">`,
    onMount(L) {
      L.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) $(b.dataset.f === 'cam' ? '#fc' : '#fi', L).click(); });
      L.addEventListener('change', e => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const img = new Image(), u = URL.createObjectURL(f);
        img.onload = () => { const k = Math.min(1, 700 / img.width), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const data = c.toDataURL('image/jpeg', .7); URL.revokeObjectURL(u); s.close(); openTxForm({ type: 'out', note: 'Struk belanja', img: data }); };
        img.src = u;
      });
    }
  });
}

/* ---------- Profil ---------- */
function openProfile() {
  const left = Math.max(0, 3 - Math.floor((Date.now() - S.trialStart) / 864e5));
  const s = sheet({
    title: esc(S.name),
    body: `<input class="inp" id="nm" style="margin-top:0" value="${esc(S.name)}" placeholder="Namamu">
    <div class="row" style="margin:10px 0"><span class="chip" style="background:var(--pri)">Trial Premium (${left} hari)</span></div>
    <button class="menu-i" data-m="cats"><span class="e">🏷️</span><span class="sp"><b>Kelola Kategori</b><small>Atur kategori pemasukan & pengeluaran</small></span>›</button>
    <button class="menu-i" data-m="debt"><span class="e">🤝</span><span class="sp"><b>Hutang & Piutang</b><small>Catat pinjaman</small></span>›</button>
    <div class="menu-i"><span class="e">🎨</span><span class="sp"><b>Tampilan & Tema</b><small>Terang · Bold · Pastel</small></span></div>
    <div class="seg" id="th" style="margin:0 0 6px"><button data-th="light">Terang</button><button data-th="bold">Bold</button><button data-th="pastel">Pastel</button></div>
    <div class="menu-i"><span class="e">🌐</span><span class="sp"><b>Bahasa</b></span><div class="seg" id="lg" style="width:120px"><button data-lg="id">🇮🇩 ID</button><button data-lg="en">🇺🇸 EN</button></div></div>
    <div class="menu-i"><span class="e">🎵</span><span class="sp"><b>Sound Effect</b></span><button class="switch ${S.set.sound ? 'on' : ''}" data-m="snd"></button></div>
    <div class="menu-i"><span class="e">🔒</span><span class="sp"><b>Kunci Aplikasi</b><small>Pakai PIN 4 angka saat buka</small></span><button class="switch ${S.set.pin ? 'on' : ''}" data-m="pin"></button></div>
    <button class="menu-i" data-m="exp"><span class="e">⬇️</span><span class="sp"><b>Backup data</b><small>Unduh file JSON</small></span>›</button>
    <button class="menu-i" data-m="imp"><span class="e">⬆️</span><span class="sp"><b>Restore data</b><small>Pulihkan dari file JSON</small></span>›</button>
    <input type="file" id="imf" accept="application/json" class="hide">
    <button class="btn red block" data-m="wipe" style="margin-top:12px">🗑 Hapus semua data</button>`,
    onMount(L) {
      const mark = () => { $$('#th button', L).forEach(b => b.classList.toggle('on', b.dataset.th === S.set.theme)); $$('#lg button', L).forEach(b => b.classList.toggle('on', b.dataset.lg === S.set.lang)); };
      mark();
      $('#nm', L).addEventListener('change', e => { S.name = e.target.value.trim() || 'Kamu'; save(); refresh(); });
      $('#imf', L).addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t); if (!d.wallets || !d.tx) throw 0; S = d; save(); location.reload(); } catch (x) { toast('File backup tidak valid'); } }); });
      L.addEventListener('click', async e => {
        const th = e.target.closest('[data-th]'); if (th) { S.set.theme = th.dataset.th; save(); applyTheme(); mark(); }
        const lg = e.target.closest('[data-lg]'); if (lg) { S.set.lang = lg.dataset.lg; save(); mark(); refresh(); }
        const m = e.target.closest('[data-m]'); if (!m) return; const a = m.dataset.m;
        if (a === 'cats') { s.close(); openCategories(); } else if (a === 'debt') { s.close(); openDebts(); }
        else if (a === 'snd') { S.set.sound = !S.set.sound; save(); m.classList.toggle('on', S.set.sound); beep(); }
        else if (a === 'pin') { if (S.set.pin) { S.set.pin = ''; save(); m.classList.remove('on'); toast('Kunci dimatikan'); } else { const p = prompt('Buat PIN 4 angka'); if (p && /^\d{4}$/.test(p)) { S.set.pin = p; save(); m.classList.add('on'); toast('PIN aktif'); } else if (p) toast('PIN harus 4 angka'); } }
        else if (a === 'exp') { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), x = document.createElement('a'); x.href = URL.createObjectURL(b); x.download = `mucuans-backup-${today()}.json`; x.click(); }
        else if (a === 'imp') $('#imf', L).click();
        else if (a === 'wipe') { if (await ask('Hapus semua data?', 'Semua dompet, transaksi, dan pengaturan akan hilang. Tidak bisa dibatalkan.', 'Hapus semua', true)) { localStorage.removeItem(KEY); location.reload(); } }
      });
    }
  });
}
