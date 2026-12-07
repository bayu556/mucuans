/* Data & helper */
const KEY = 'mucuans.v1';
const COLORS = {
  yellow: ['#ffd95e', '#ffb800'], blue: ['#8fb8f0', '#5f95e0'], green: ['#a6e08a', '#6cc24a'],
  pink: ['#f9b4d6', '#f07fb4'], purple: ['#c9b3f5', '#9d7be8'], orange: ['#ffbb7a', '#ff9440'],
  mint: ['#7fe5b9', '#3fc88f'], red: ['#ff9d92', '#ff6a5a']
};
const DEF_CATS = [
  { id: 'c1', n: 'Makan & Minum', e: '🍔', t: 'out' }, { id: 'c2', n: 'Transport', e: '🚗', t: 'out' },
  { id: 'c3', n: 'Hiburan', e: '🎮', t: 'out' }, { id: 'c4', n: 'Belanja', e: '🛍️', t: 'out' },
  { id: 'c5', n: 'Tagihan', e: '💳', t: 'out' }, { id: 'c6', n: 'Kesehatan', e: '🏥', t: 'out' },
  { id: 'c7', n: 'Pendidikan', e: '📚', t: 'out' }, { id: 'c8', n: 'Tabungan', e: '🐷', t: 'out' },
  { id: 'c9', n: 'Lainnya', e: '📦', t: 'out' },
  { id: 'i1', n: 'Gaji', e: '💼', t: 'in' }, { id: 'i2', n: 'Bonus', e: '🎁', t: 'in' },
  { id: 'i3', n: 'Usaha', e: '🏪', t: 'in' }, { id: 'i4', n: 'Lainnya', e: '📦', t: 'in' }
];
const fresh = () => ({
  name: 'Kamu', trialStart: Date.now(),
  wallets: [{ id: 'w1', n: 'Dompet Utama', cur: 'IDR', color: 'purple', init: 0, count: true, kind: 'wallet' }],
  cats: DEF_CATS.map(c => ({ ...c })), tx: [], goals: {}, challenges: [], dreams: [], debts: [], invest: [],
  set: { lang: 'id', sound: true, theme: 'light', pin: '', hide: false }
});
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.wallets) S = fresh();
  const f = fresh(); for (const k in f) if (S[k] === undefined) S[k] = f[k];
  S.set = Object.assign(f.set, S.set);
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Penyimpanan penuh'); } }, 50); }
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* dates */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ym = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const fmtDate = s => { const d = new Date(s + 'T00:00:00'); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const weekStart = (s = today()) => { const d = new Date(s + 'T00:00:00'); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); };

/* money */
const nf = new Intl.NumberFormat('id-ID');
const fmt = (n, cur = 'IDR') => (n < 0 ? '-' : '') + (cur === 'USD' ? '$' : 'Rp ') + nf.format(Math.abs(Math.round(cur === 'USD' ? n * 100 : n)) / (cur === 'USD' ? 100 : 1));
const num = v => Number(String(v ?? '').replace(/[^\d]/g, '')) || 0;

/* domain */
const wallet = id => S.wallets.find(w => w.id === id);
const cat = id => S.cats.find(c => c.id === id);
function balance(w) {
  let b = Number(w.init) || 0;
  for (const t of S.tx) {
    if (t.type === 'in' && t.w === w.id) b += t.amt;
    else if (t.type === 'out' && t.w === w.id) b -= t.amt;
    else if (t.type === 'tr') { if (t.w === w.id) b -= t.amt; if (t.to === w.id) b += t.amt; }
  }
  return b;
}
const totalAset = () => S.wallets.filter(w => w.count && w.cur === 'IDR').reduce((a, w) => a + balance(w), 0);
function sumTx(from, to, f = {}) {
  let i = 0, o = 0;
  for (const t of S.tx) {
    if (t.d < from || t.d > to || t.type === 'tr') continue;
    if (f.w && t.w !== f.w) continue;
    if (t.type === 'in') i += t.amt; else o += t.amt;
  }
  return { i, o, net: i - o };
}
const monthRange = k => { const [y, m] = k.split('-').map(Number); return [`${k}-01`, `${k}-${pad(new Date(y, m, 0).getDate())}`]; };
function addTx(t) { S.tx.push({ id: uid(), ...t }); save(); }
function rollChallenges() {
  const td = today();
  for (const c of S.challenges) {
    if (c.repeat && c.end < td) {
      const len = Math.round((new Date(c.end) - new Date(c.start)) / 864e5) + 1;
      while (c.end < td) { c.start = addDays(c.start, len); c.end = addDays(c.end, len); }
    }
  }
}
function challengeSpent(c) {
  let s = 0;
  for (const t of S.tx) {
    if (t.type !== 'out' || t.d < c.start || t.d > c.end) continue;
    if (c.wallet && t.w !== c.wallet) continue;
    if (c.cats.length && !c.cats.includes(t.cat)) continue;
    s += t.amt;
  }
  return s;
}

/* i18n (ringkas) */
const EN = {
  'Home': 'Home', 'Scan Struk': 'Scan Receipt', 'Transaksi': 'Transactions', 'Report': 'Report',
  'Yuk Catat!': 'Log it!', 'Pemasukan': 'Income', 'Pengeluaran': 'Expense', 'Transfer': 'Transfer',
  'Pengeluaran Minggu Ini': 'This Week Spending', 'Transaksi Terakhir': 'Recent Transactions', 'Lihat Semua': 'See All',
  'Yuk cek uang kamu hari ini': 'Check your money today', 'Halo': 'Hello', 'Simpan': 'Save', 'Batal': 'Cancel', 'Features': 'Features',
  'Belum ada transaksi': 'No transactions yet', 'Kategori': 'Category', 'Catatan': 'Note', 'Tanggal': 'Date'
};
const t = s => (S.set.lang === 'en' && EN[s]) || s;
