/*
 * AGL Smart Finance — application UI (Bahasa Melayu)
 * Private: all data is stored only on this device (IndexedDB). No servers, no analytics.
 */
import * as F from './finance.js';
import * as DB from './db.js';
import { barChart, lineChart, donut, initChartTips } from './charts.js';

export const APP_VERSION = '1.7.0';

/* ================================================================== */
/* State & helpers                                                     */
/* ================================================================== */
const S = { settings: F.defaultSettings(), days: [], txns: [], allocations: [], stock: [], orders: [] };
const ui = { posDay: null, lastLine: -1, plist: null, cart: [], cartNote: '', kTab: 'menu', kCat: 'Semua', kPay: 'tunai', view: 'utama', calMonth: null, repMode: 'bulan', repMonth: null, repYear: null, fund: 'SUBUH', newColor: null, expTab: 'kos', wFund: 'SUBUH', busy: false, locked: false, hiddenAt: 0 };

const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rm = (v, o) => F.fmtRM(v, o);
const T = () => F.todayKL();
const fd = d => F.fmtDate(d, S.settings.dateFormat);
const fdl = d => `${F.DAY_NAMES[F.dow(d)]}, ${F.fmtDate(d, 'long')}`;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const nowIso = () => new Date().toISOString();
const COLORS = { red: '#9B1B1B', grey: '#9CA3AF', orange: '#F59E0B', SALAM: '#16A34A', AGL: '#D4A017' };
/* ---------- fund helpers (any number of tabung) ---------- */
const FL = opts => F.fundList(S, opts);
const FI = id => F.fundInfo(S, id);
const FN = id => F.fundName(S, id);
const FC = id => FI(id).color || '#64748B';
const short = id => FN(id).replace(/^Tabung\s+/i, '');
const fvars = id => `--fc:${FC(id)};--ft:${id === 'AGL' ? '#2B1700' : '#fff'}`;
const lockIc = id => FI(id).locked ? ' ' + ICON.lock : '';
const dot = id => `<span class="dot" style="background:${FC(id)}"></span>`;
const fundsCols = n => `grid-template-columns:repeat(${n <= 3 ? n : 2},minmax(0,1fr))`;
const pctOk = () => F.validatePct(S.settings.pct, F.fundIds(S)).ok;
const ICON = {
  lock: '<svg viewBox="0 0 24 24" class="ic"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2"/></svg>',
  fund: '<svg viewBox="0 0 24 24"><path d="M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="14" r="2" fill="currentColor"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.2 11h11l2-8H6.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="19.5" r="1.5" fill="currentColor"/><circle cx="17" cy="19.5" r="1.5" fill="currentColor"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor"/></svg>',
  warn: '⚠️', ok: '✅'
};

function toast(msg, kind = '') {
  const el = $('#toast'); el.textContent = msg; el.className = 'toast show ' + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => el.className = 'toast', 2800);
}

/* ---------- dialogs & sheets ---------- */
function openSheet(html, onMount) {
  const root = $('#sheet');
  root.innerHTML = `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-panel" role="dialog" aria-modal="true"><div class="sheet-handle"></div><button class="sheet-x" data-act="closeSheet" aria-label="Tutup">✕</button>${html}</div>`;
  root.classList.add('open'); document.body.classList.add('noscroll');
  if (onMount) onMount(root.querySelector('.sheet-panel'));
}
function closeSheet() { const r = $('#sheet'); r.classList.remove('open'); r.innerHTML = ''; document.body.classList.remove('noscroll'); }

/** ask({title,msg,ok,danger,typeWord,input}) → Promise<boolean|string> */
function ask({ title, msg = '', ok = 'Ya', cancel = 'Batal', danger = false, typeWord = null, input = null, html = '' }) {
  return new Promise(resolve => {
    const root = $('#dialog');
    root.innerHTML = `<div class="dlg-bg"></div><div class="dlg" role="alertdialog">
      <h3>${esc(title)}</h3>${msg ? `<p>${esc(msg)}</p>` : ''}${html}
      ${input ? `<textarea class="inp" id="dlgIn" rows="2" placeholder="${esc(input)}"></textarea>` : ''}
      ${typeWord ? `<p class="small">Taip <b>${esc(typeWord)}</b> untuk mengesahkan.</p><input class="inp" id="dlgType" autocomplete="off" autocapitalize="characters">` : ''}
      <div class="dlg-btns">${cancel ? `<button class="btn ghost" id="dlgNo">${esc(cancel)}</button>` : ''}<button class="btn ${danger ? 'danger' : 'primary'}" id="dlgOk">${esc(ok)}</button></div></div>`;
    root.classList.add('open');
    const finish = v => { root.classList.remove('open'); root.innerHTML = ''; resolve(v); };
    $('#dlgOk').onclick = () => {
      if (typeWord && ($('#dlgType').value || '').trim().toUpperCase() !== typeWord) { toast(`Sila taip ${typeWord}`, 'err'); return; }
      if (input) { const v = ($('#dlgIn').value || '').trim(); if (!v) { toast('Sila isi sebab.', 'err'); return; } finish(v); return; }
      finish(true);
    };
    if (cancel) $('#dlgNo').onclick = () => finish(false);
  });
}
const info = (title, msg, html = '') => ask({ title, msg, html, ok: 'OK', cancel: null });

const moneyInput = (name, sen = null, extra = '') =>
  `<label class="money"><span>RM</span><input name="${name}" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="0.00" value="${sen === null ? '' : F.senToInput(sen)}" ${extra}></label>`;

function readMoney(form, name, { allowZero = false } = {}) {
  const raw = form.elements[name].value;
  const v = F.toSen(raw);
  if (isNaN(v)) throw new Error('Jumlah tidak sah. Contoh: 650 atau 650.50');
  if (!allowZero && v === 0) throw new Error('Jumlah mesti lebih daripada RM 0.00');
  return v;
}

async function guarded(fn) {
  if (ui.busy) return; ui.busy = true;
  try { await fn(); } catch (e) { console.warn(e.message); toast(e.message || String(e), 'err'); } finally { ui.busy = false; }
}

/* ================================================================== */
/* Persistence                                                         */
/* ================================================================== */
async function saveSettings() { await DB.write([{ store: 'kv', put: { key: 'settings', value: S.settings } }]); }
async function putDay(day) { await DB.write([{ store: 'days', put: day }]); S.days = S.days.filter(d => d.date !== day.date).concat(day); }
async function delDay(date) { await DB.write([{ store: 'days', del: date }]); S.days = S.days.filter(d => d.date !== date); }
async function putTxn(t) { await DB.write([{ store: 'txns', put: t }]); S.txns = S.txns.filter(x => x.id !== t.id).concat(t); }
async function delTxn(id) { await DB.write([{ store: 'txns', del: id }]); S.txns = S.txns.filter(x => x.id !== id); }
async function putAlloc(a) { await DB.write([{ store: 'allocations', put: a }]); S.allocations = S.allocations.filter(x => x.weekId !== a.weekId).concat(a); }
async function delAlloc(w) { await DB.write([{ store: 'allocations', del: w }]); S.allocations = S.allocations.filter(x => x.weekId !== w); }
async function putStock(r) { await DB.write([{ store: 'stock', put: r }]); S.stock = S.stock.filter(x => x.month !== r.month).concat(r); }

async function loadState() {
  const all = await DB.loadAll();
  const kv = Object.fromEntries(all.kv.map(r => [r.key, r.value]));
  S.settings = F.normalizeSettings(kv.settings || {});
  S.days = all.days; S.txns = all.txns; S.allocations = all.allocations; S.stock = all.stock; S.orders = all.orders || [];
}

async function applyFixedExpenses() {
  const due = F.dueFixedExpenses(S, T());
  for (const t of due) await putTxn({ ...t, id: uid(), createdAt: nowIso() });
  if (due.length) toast(`${due.length} belanja bulanan tetap direkodkan secara automatik.`);
}

/** Warn if a record lands in a week whose allocation is already confirmed / before latest allocation. */
function weekWarning(date) {
  const w = F.weekIdOf(S, date);
  if (S.allocations.some(a => a.weekId === w)) return 'Agihan minggu ini sudah disahkan. Semak "Perubahan selepas agihan" di tab Tabung.';
  const last = F.latestAllocation(S);
  if (last && w < last.weekId) return 'Tarikh ini sebelum agihan terakhir. Rekod disimpan, tetapi tidak termasuk dalam agihan mingguan.';
  return '';
}

/* ================================================================== */
/* Actions: sales, cuti, expenses, capital, withdrawals, allocations    */
/* ================================================================== */
async function saveSales(date, sen) {
  if (!F.isValidDate(date)) throw new Error('Tarikh tidak sah.');
  if (date > T()) throw new Error('Tidak boleh rekod jualan untuk tarikh akan datang.');
  if (F.ordersOn(S, date).length) throw new Error('Jualan tarikh ini direkod melalui Kaunter. Tambah atau batalkan pesanan di Kaunter.');
  const ex = F.dayMap(S).get(date);
  if (ex && ex.status === 'open' && ex.sales === sen) { toast('Jualan sama sudah direkod. Tiada perubahan.'); return true; }
  if (ex && ex.status === 'open') {
    if (!await ask({ title: 'Gantikan jualan?', msg: `Jualan ${fd(date)} sudah direkod ${rm(ex.sales)}. Gantikan dengan ${rm(sen)}?`, ok: 'Gantikan' })) return false;
  }
  if (ex && ex.status === 'closed') {
    if (!await ask({ title: 'Tukar Cuti ke Berniaga?', msg: `${fd(date)} ditandakan Cuti. Tukar kepada hari berniaga dengan jualan ${rm(sen)}?`, ok: 'Tukar' })) return false;
  }
  if (sen === 0 && !await ask({ title: 'Jualan RM 0.00?', msg: 'Simpan sebagai hari berniaga tanpa jualan? (Jika tidak berniaga, tekan Cuti.)', ok: 'Simpan RM 0.00' })) return false;
  await putDay({ date, status: 'open', sales: sen, updatedAt: nowIso() });
  const w = weekWarning(date);
  toast(w ? '✅ Disimpan. ' + w : `✅ Jualan ${rm(sen)} disimpan`, w ? 'warn' : 'ok');
  return true;
}

async function markCuti(date) {
  if (date > T()) throw new Error('Tidak boleh tanda cuti untuk tarikh akan datang.');
  if (F.ordersOn(S, date).length) throw new Error('Ada pesanan Kaunter pada tarikh ini. Batalkan pesanan dahulu jika benar-benar cuti.');
  const ex = F.dayMap(S).get(date);
  if (ex && ex.status === 'closed') { toast('Tarikh ini sudah ditandakan Cuti.'); return true; }
  if (ex && ex.status === 'open') {
    if (!await ask({ title: 'Tukar kepada Cuti?', msg: `${fd(date)} ada jualan ${rm(ex.sales)}. Jualan ini akan dibuang jika ditukar kepada Cuti.`, ok: 'Tukar ke Cuti', danger: true })) return false;
  }
  await putDay({ date, status: 'closed', sales: 0, updatedAt: nowIso() });
  toast('Ditandakan Cuti', 'ok');
  return true;
}

async function clearDay(date) {
  if (F.ordersOn(S, date).length) throw new Error('Ada pesanan Kaunter pada tarikh ini. Batalkan pesanan di Kaunter dahulu.');
  if (!await ask({ title: 'Padam rekod hari ini?', msg: `Rekod jualan/cuti untuk ${fd(date)} akan dipadam. Tarikh ini akan jadi "Belum direkod".`, ok: 'Padam', danger: true })) return false;
  await delDay(date); toast('Rekod dipadam'); return true;
}

/* ================================================================== */
/* Rendering — shell                                                   */
/* ================================================================== */
function render() {
  if (!S.settings.setupDone) { renderSetup(); return; }
  $('#app').classList.remove('hidden');
  renderHeader();
  const v = { utama: viewUtama, rekod: viewRekod, tabung: viewTabung, laporan: viewLaporan, tetapan: viewTetapan, kaunter: viewKaunter }[ui.view];
  $('#view').innerHTML = v();
  document.body.classList.toggle('k-mode', ui.view === 'kaunter');
  renderCartBar();
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === ui.view));
  afterRender();
}

function renderHeader() {
  const s = S.settings;
  const logo = s.logo ? `<img src="${s.logo}" alt="" class="logo-img">` : `<div class="logo-badge">${esc(s.shortName || 'AGL')}</div>`;
  $('#hdr').innerHTML = `${logo}<div class="hdr-t"><b>${esc(s.businessName.toUpperCase())}</b><span>${fdl(T())}</span></div>${s.demo ? '<span class="demo-tag">DEMO</span>' : ''}`;
}

function afterRender() {
  // Enter key in forms on the main view
  const f = $('#todayForm');
  if (f) f.onsubmit = e => { e.preventDefault(); guarded(async () => { const v = readMoney(f, 'amt', { allowZero: true }); if (await saveSales(T(), v)) render(); }); };
  bindSettingsForms();
}

/* ================================================================== */
/* View: UTAMA                                                         */
/* ================================================================== */
function viewUtama() {
  const t = T(), s = S.settings;
  const ws = F.weekIdOf(S, t), we = F.addDays(ws, 6), ym = F.monthKey(t), pym = F.addMonths(ym, -1);
  const today = F.dayMap(S).get(t);
  const wk = F.rangeStats(S, ws, we, t);
  const mo = F.rangeStats(S, F.monthStart(ym), F.monthEnd(ym), t);
  const pmo = F.rangeStats(S, F.monthStart(pym), F.monthEnd(pym), t);
  const bal = F.fundBalances(S);
  const proj = F.projectPending(S, t);
  const ready = proj.list.filter(a => a.ready);
  const alerts = [];

  if (bal.AGL < s.minCapital) alerts.push(`<div class="alert red">${ICON.warn} <div><b>Modal perniagaan tidak mencukupi.</b><br>Tabung AGL ${rm(bal.AGL)} — minimum ${rm(s.minCapital)}. Kurang <b>${rm(s.minCapital - bal.AGL)}</b>.</div></div>`);
  if (ready.length) alerts.push(`<button class="alert gold" data-act="go" data-arg="tabung">🗓️ <div><b>${ready.length} agihan mingguan menunggu pengesahan.</b><br>Tekan untuk semak & sahkan.</div></button>`);
  if (backupDue()) alerts.push(`<button class="alert blue" data-act="backup">💾 <div><b>Masa untuk buat sandaran data.</b><br>${s.lastBackup ? 'Sandaran terakhir: ' + fd(s.lastBackup.slice(0, 10)) : 'Belum pernah buat sandaran.'} Tekan untuk sandaran sekarang.</div></button>`);
  if (!pctOk()) alerts.push(`<button class="alert red" data-act="go" data-arg="tetapan">${ICON.warn} <div><b>Peratus agihan tabung tidak berjumlah 100%.</b><br>Agihan mingguan tidak boleh disahkan. Tekan untuk betulkan di Tetapan.</div></button>`);
  const oldUnpaid = F.unpaidOrders(S).filter(o => o.date < t);
  if (oldUnpaid.length) alerts.push(`<button class="alert red" data-act="go" data-arg="kaunter">${ICON.warn} <div><b>${oldUnpaid.length} pesanan dari hari sebelumnya belum dibayar</b> (${rm(oldUnpaid.reduce((a, o) => a + o.total, 0))}). Tekan untuk semak di Kaunter.</div></button>`);
  if (s.demo) alerts.push(`<div class="alert grey">🧪 <div>Anda sedang menggunakan <b>data demo</b>. Kosongkan di Tetapan sebelum guna sebenar.</div></div>`);

  let todayCard;
  const nOrd = F.ordersOn(S, t).length;
  if (s.posEnabled && ((s.menu || []).some(m => !m.hidden) || nOrd) && !(today && today.status === 'closed')) {
    todayCard = `<div class="today ${nOrd ? 'done' : ''}"><div class="lbl">Jualan Hari Ini · ${F.DAY_NAMES[F.dow(t)]}</div><div class="big">${rm(today ? today.sales : 0)}</div>
      <div class="hint">${nOrd ? `${nOrd} pesanan melalui Kaunter` : today ? 'Direkod secara manual' : 'Belum ada jualan direkod'}${s.queueEnabled && F.queueOrders(S).length ? ` · 🟠 <b>${F.queueOrders(S).length} dalam giliran</b>` : ''}${F.unpaidOrders(S).length ? ` · ${F.unpaidOrders(S).length} belum bayar` : ''}</div>
      <button class="btn gold big-btn full" data-act="go" data-arg="kaunter">🧾 Buka Kaunter</button>
      <div class="row2">${nOrd ? `<button class="btn ghost-w" data-act="daySheet" data-arg="${t}">Butiran hari ini</button>` : `<button class="btn ghost-w" data-act="salesSheet" data-arg="${t}">Rekod jumlah manual</button>`}${nOrd || today ? '' : `<button class="btn ghost-w" data-act="cuti" data-arg="${t}">Cuti</button>`}${today && !nOrd ? `<button class="btn ghost-w" data-act="daySheet" data-arg="${t}">Butiran</button>` : ''}</div>
      ${!nOrd && !today && !s.operatingDows.includes(F.dow(t)) ? '<div class="hint">Hari ini biasanya cuti — tekan Cuti jika tidak berniaga.</div>' : ''}</div>`;
  } else if (today && today.status === 'open') {
    todayCard = `<div class="today done"><div class="lbl">Jualan Hari Ini</div><div class="big">${rm(today.sales)}</div>
      <div class="row2"><button class="btn light" data-act="salesSheet" data-arg="${t}">Kemaskini</button><button class="btn ghost-w" data-act="daySheet" data-arg="${t}">Butiran hari ini</button></div></div>`;
  } else if (today && today.status === 'closed') {
    todayCard = `<div class="today closed"><div class="lbl">Hari Ini</div><div class="big">Cuti 🌙</div>
      <div class="row2">${s.posEnabled ? `<button class="btn light" data-act="go" data-arg="kaunter">🧾 Buka Kaunter</button>` : ''}<button class="btn light" data-act="salesSheet" data-arg="${t}">Tukar ke Berniaga</button></div></div>`;
  } else {
    todayCard = `<form class="today" id="todayForm" autocomplete="off"><div class="lbl">Jualan Hari Ini · ${F.DAY_NAMES[F.dow(t)]}</div>
      ${moneyInput('amt', null, 'id="todayAmt" aria-label="Jumlah jualan hari ini"')}
      <div class="row2"><button class="btn gold big-btn" type="submit">Simpan</button><button class="btn light big-btn" type="button" data-act="cuti" data-arg="${t}">Cuti</button></div>
      ${s.operatingDows.includes(F.dow(t)) ? '' : '<div class="hint">Hari ini biasanya cuti — tekan Cuti, atau masukkan jualan jika berniaga.</div>'}
      ${s.posEnabled ? '<button type="button" class="btn ghost-w full" data-act="go" data-arg="kaunter">🧾 Guna Kaunter (rekod setiap pesanan)</button>' : ''}</form>`;
  }

  const cmp = F.percentChange(mo.avg, pmo.avg);
  const cmpTxt = cmp === null ? 'Tiada data bulan lepas' : `${cmp >= 0 ? '▲' : '▼'} ${Math.abs(cmp)}% berbanding ${F.MONTH_NAMES[Number(pym.slice(5)) - 1]}`;
  const est = proj.list.find(a => a.weekId === ws);

  return `
  ${alerts.join('')}
  ${todayCard}
  <div class="qa">
    <button data-act="salesSheet" data-arg="${t}"><span class="qi red">${ICON.plus}</span>Rekod Jualan</button>
    <button data-act="expSheet"><span class="qi gold">${ICON.cart}</span>Rekod Modal/Kos</button>
    <button data-act="wSheet"><span class="qi blue">${ICON.out}</span>Pengeluaran</button>
    <button data-act="cuti" data-arg="${t}"><span class="qi grey">${ICON.moon}</span>Tandakan Cuti</button>
  </div>

  <h2 class="sec">Ringkasan</h2>
  <div class="kpis">
    ${kpi('Jualan minggu ini', rm(wk.sales), `${fd(ws)} – ${fd(we)}`)}
    ${kpi('Jualan bulan ini', rm(mo.sales), F.fmtMonth(ym))}
    ${kpi('Belanja perniagaan (bulan)', rm(mo.expenses), `${mo.purchaseCount} rekod belian`)}
    ${kpi('Modal tersedia (Tabung AGL)', rm(bal.AGL), bal.AGL >= s.minCapital ? `Lebihan atas minimum: ${rm(bal.AGL - s.minCapital)}` : 'Bawah minimum!', bal.AGL < s.minCapital ? 'bad' : '')}
    ${kpi('Lebihan Tunai minggu ini', rm(wk.surplus), wk.otherIncome ? 'Jualan + sampingan − belanja' : 'Jualan − belanja', wk.surplus < 0 ? 'bad' : 'good')}
    ${kpi('Lebihan Tunai bulan ini', rm(mo.surplus), mo.otherIncome ? 'Jualan + sampingan − belanja' : 'Jualan − belanja', mo.surplus < 0 ? 'bad' : 'good')}
    ${mo.otherIncome ? kpi('Pendapatan sampingan (bulan)', rm(mo.otherIncome), Object.keys(mo.bySource).join(', ')) : ''}
    ${kpi('Purata jualan sehari', rm(mo.avg), 'Hari berniaga sahaja')}
    ${kpi('Hari berniaga / cuti', `${mo.opDays} / ${mo.closedDays}`, mo.unrecorded ? `${mo.unrecorded} hari belum direkod` : 'Semua hari direkod', mo.unrecorded ? 'warnc' : '')}
  </div>

  <h2 class="sec">Tabung</h2>
  <div class="funds" style="${fundsCols(FL().length)}">${FL().map(f => fundMini(f.id, bal[f.id])).join('')}</div>
  <div class="card pend" data-act="go" data-arg="tabung">
    <div class="card-h"><b>Agihan belum disahkan</b><span class="pill">${proj.list.length} minggu</span></div>
    ${FL().map(f => `<div class="pend-row">${dot(f.id)}${esc(short(f.id))}${f.id === 'AGL' ? ' (modal + simpanan)' : ''}<b>${rm(proj.totals.funds[f.id] || 0)}</b></div>`).join('')}
    <div class="small muted">Tunai jualan belum diagih: <b>${rm(F.pendingCash(S))}</b>${est ? ' · termasuk anggaran minggu semasa' : ''}</div>
  </div>

  <h2 class="sec">Prestasi berbanding bulan lepas</h2>
  <div class="card cmp">
    <div><span class="muted small">Purata sehari</span><b>${rm(mo.avg)}</b><span class="${cmp === null ? 'muted' : cmp >= 0 ? 'up' : 'down'} small">${cmpTxt}</span></div>
    <div class="cmp-grid">
      <div><span>Bulan ini</span><b>${rm(mo.sales)}</b><small>${mo.opDays} hari berniaga</small></div>
      <div><span>Bulan lepas</span><b>${rm(pmo.sales)}</b><small>${pmo.opDays} hari berniaga</small></div>
      <div><span>Lebihan tunai</span><b>${rm(mo.surplus)}</b><small>lepas: ${rm(pmo.surplus)}</small></div>
    </div>
  </div>
  <p class="foot">Data disimpan dalam telefon ini sahaja · v${APP_VERSION}</p>`;
}
const kpi = (l, v, sub = '', cls = '') => `<div class="kpi ${cls}"><span>${esc(l)}</span><b>${v}</b><small>${esc(sub)}</small></div>`;
function fundMini(id, bal) {
  return `<button class="fund ${id === 'AGL' ? 'agl' : 'dyn'}" style="${fvars(id)}" data-act="fund" data-arg="${id}"><span>${esc(FN(id))}${lockIc(id)}</span><b>${rm(bal || 0)}</b></button>`;
}
function backupDue() {
  const s = S.settings, t = T();
  if (s.demo) return false;
  const hasData = S.days.length + S.txns.length > 0;
  if (!hasData) return false;
  if (!s.lastBackup) return !s.setupDate || F.addDays(s.setupDate, 7) <= t;
  return F.addDays(s.lastBackup.slice(0, 10), 7) <= t;
}

/* ================================================================== */
/* Sheets: sales / expense / capital / withdrawal / day                */
/* ================================================================== */
function salesSheet(date = T()) {
  const ex = F.dayMap(S).get(date);
  openSheet(`<h3>Rekod Jualan</h3>
    <form id="sf" autocomplete="off">
      <label class="fl">Tarikh<input type="date" name="date" class="inp" value="${date}" max="${T()}" required></label>
      <div class="cur" id="sfCur"></div>
      <label class="fl">Jumlah jualan</label>${moneyInput('amt', ex && ex.status === 'open' ? ex.sales : null)}
      <div class="row2"><button class="btn primary big-btn" type="submit">Simpan</button><button class="btn light big-btn" type="button" id="sfCuti">Cuti</button></div>
    </form>`, p => {
    const f = $('#sf', p);
    const upd = () => { const d = F.dayMap(S).get(f.date.value); $('#sfCur', p).innerHTML = d ? (d.status === 'open' ? `Sudah direkod: <b>${rm(d.sales)}</b>` : 'Sudah ditandakan <b>Cuti</b>') : 'Belum direkod'; };
    f.date.onchange = () => { upd(); const d = F.dayMap(S).get(f.date.value); f.amt.value = d && d.status === 'open' ? F.senToInput(d.sales) : ''; };
    upd(); setTimeout(() => f.amt.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => { const v = readMoney(f, 'amt', { allowZero: true }); if (await saveSales(f.date.value, v)) { closeSheet(); render(); } }); };
    $('#sfCuti', p).onclick = () => guarded(async () => { if (await markCuti(f.date.value)) { closeSheet(); render(); } });
  });
}

function expSheet({ date = T(), edit = null, tab = null } = {}) {
  ui.expTab = edit ? (edit.type === 'expense' ? 'kos' : 'modal') : (tab || ui.expTab);
  const isKos = ui.expTab === 'kos';
  const bal = F.fundBalances(S).AGL;
  const cats = F.CATEGORIES.map(c => `<button type="button" class="chip ${edit && edit.category === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  openSheet(`<h3>${edit ? 'Edit rekod' : 'Rekod Modal / Kos'}</h3>
    ${edit ? '' : recSeg(isKos ? 'kos' : 'modal')}
    ${isKos && !edit ? `<div class="chips mode"><button type="button" class="chip on">Jumlah sahaja</button><button type="button" class="chip" data-act="plSheet" data-arg="${date}">📋 Senarai item (satu persatu)</button></div>` : ''}
    <form id="ef" autocomplete="off">
      ${edit && edit.item !== undefined ? `<label class="fl">Item<input class="inp" name="item" maxlength="40" value="${esc(edit.item || '')}"></label>
      <div class="row2"><label class="fl">Kuantiti<input class="inp" name="qty" inputmode="decimal" value="${edit.qty ?? ''}"></label><label class="fl">Unit<select class="inp" name="unit">${F.UNITS.map(u => `<option ${u === edit.unit ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>` : ''}
      <label class="fl">Tarikh<input type="date" name="date" class="inp" value="${edit ? edit.date : date}" max="${T()}" required></label>
      <label class="fl">${isKos ? 'Jumlah belian' : 'Jumlah modal tambahan (wang pemilik)'}</label>${moneyInput('amt', edit ? edit.amount : null)}
      ${isKos ? `<label class="fl">Kategori <span class="muted">(pilihan)</span></label><div class="chips" id="cats">${cats}</div>` : ''}
      <label class="fl">Catatan <span class="muted">(pilihan)</span><input name="note" class="inp" maxlength="80" value="${esc(edit?.note || '')}" placeholder="${isKos ? 'cth: belian stok mingguan' : 'cth: tambah modal dari simpanan sendiri'}"></label>
      <div class="note-box">${isKos ? `Dibayar daripada <b>Tabung AGL</b> (baki ${rm(bal)}). Akan dipulihkan semasa agihan mingguan.` : 'Modal tambahan dimasukkan ke <b>Tabung AGL</b>. Ia <b>bukan</b> jualan atau keuntungan.'}</div>
      <button class="btn primary big-btn full" type="submit">Simpan</button>
      ${edit ? `<button class="btn danger-o full" type="button" id="efDel">Padam rekod ini</button>` : ''}
    </form>`, p => {
    const f = $('#ef', p); let cat = edit?.category || '';
    p.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { const c = b.dataset.cat; cat = cat === c ? '' : c; p.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x.dataset.cat === cat)); });
    setTimeout(() => f.amt.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const amount = readMoney(f, 'amt'); const d = f.date.value;
      if (!F.isValidDate(d) || d > T()) throw new Error('Tarikh tidak sah atau akan datang.');
      const note = f.note.value.trim();
      if (isKos) {
        // duplicate detection: same date/amount/category saved in the last 2 minutes
        const dup = !edit && S.txns.find(t => t.type === 'expense' && t.date === d && t.amount === amount && (t.category || '') === cat && Date.now() - Date.parse(t.createdAt || 0) < 120000);
        if (dup && !await ask({ title: 'Rekod serupa?', msg: `Belian ${rm(amount)} pada ${fd(d)} baru sahaja disimpan. Simpan sekali lagi?`, ok: 'Simpan lagi' })) return;
        const balNow = F.fundBalances(S).AGL + (edit ? edit.amount : 0);
        if (amount > balNow && !await ask({ title: 'Modal tidak mencukupi', msg: `Baki Tabung AGL hanya ${rm(balNow)}. Jika anda guna wang sendiri, rekodkan juga "Tambah Modal". Simpan belian ini?`, ok: 'Simpan juga' })) return;
      }
      const t = edit ? { ...edit, date: d, amount, note, updatedAt: nowIso() } : { id: uid(), type: isKos ? 'expense' : 'capital_in', fund: 'AGL', date: d, amount, note, createdAt: nowIso() };
      if (isKos) t.category = cat;
      if (edit && f.item) {
        t.item = f.item.value.trim(); const q = f.qty.value.trim().replace(',', '.');
        if (q && !(Number(q) > 0)) throw new Error('Kuantiti tidak sah.');
        t.qty = q ? Number(q) : null; t.unit = q ? f.unit.value : '';
      }
      await putTxn(t);
      const w = isKos ? weekWarning(d) : '';
      toast(w ? '✅ Disimpan. ' + w : `✅ ${isKos ? 'Belian' : 'Modal'} ${rm(amount)} disimpan`, w ? 'warn' : 'ok');
      closeSheet(); render();
    }); };
    if (edit) $('#efDel', p).onclick = () => guarded(async () => { if (await deleteTxnFlow(edit)) { closeSheet(); render(); } });
  });
}

/** 📋 Senarai item — copy a purchase receipt line by line. Saved as one expense per line (same groupId). */
function purchaseListSheet(date = T()) {
  if (!ui.plist) ui.plist = [{}, {}];
  const pastItems = new Map();
  for (const t of [...S.txns].sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))) if (t.type === 'expense' && t.item) pastItems.set(t.item.toLowerCase(), t);
  const names = [...new Set([...[...pastItems.values()].map(t => t.item), ...F.CATEGORIES.filter(c => c !== 'Lain-lain')])];
  const rowHtml = (l, i) => `<div class="pl-row" data-i="${i}">
      <div class="pl-a"><input class="inp" data-f="item" list="itemlist" maxlength="40" placeholder="Item ${i + 1} (cth: Ayam)" value="${esc(l.item || '')}">
        <label class="money sm"><span>RM</span><input data-f="amount" inputmode="decimal" placeholder="0.00" value="${esc(l.amount || '')}"></label></div>
      <div class="pl-b"><input class="inp" data-f="qty" inputmode="decimal" placeholder="Kuantiti" value="${esc(l.qty || '')}">
        <select class="inp" data-f="unit">${F.UNITS.map(u => `<option ${u === (l.unit || 'kg') ? 'selected' : ''}>${u}</option>`).join('')}</select>
        <select class="inp" data-f="category"><option value="">Kategori…</option>${F.CATEGORIES.map(c => `<option ${c === l.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <button type="button" class="btn tiny danger-o" data-del="${i}" aria-label="Buang baris">✕</button></div></div>`;
  openSheet(`<h3>Rekod Modal / Kos</h3>${recSeg('kos')}
    <div class="chips mode"><button type="button" class="chip" data-act="expTab" data-arg="kos">Jumlah sahaja</button><button type="button" class="chip on">📋 Senarai item (satu persatu)</button></div>
    <form id="plf" autocomplete="off">
      <div class="row2"><label class="fl">Tarikh<input type="date" name="date" class="inp" value="${date}" max="${T()}" required></label>
        <label class="fl">Kedai / catatan<input name="note" class="inp" maxlength="60" placeholder="cth: Pasar borong"></label></div>
      <datalist id="itemlist">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div id="plRows">${ui.plist.map(rowHtml).join('')}</div>
      <button type="button" class="btn light full" id="plAdd">+ Tambah item</button>
      <div class="rv strong pl-total"><span>Jumlah keseluruhan</span><b id="plTot">RM 0.00</b></div>
      <div class="note-box small">Dibayar daripada <b>Tabung AGL</b> (baki ${rm(F.fundBalances(S).AGL)}). Setiap item direkod mengikut kategorinya. Kuantiti dan kategori adalah pilihan.</div>
      <button class="btn primary big-btn full" type="submit">Simpan senarai</button></form>`, p => {
    const f = $('#plf', p), box = $('#plRows', p);
    const sync = () => { ui.plist = [...box.querySelectorAll('.pl-row')].map(r => Object.fromEntries([...r.querySelectorAll('[data-f]')].map(x => [x.dataset.f, x.value]))); };
    const total = () => { let t = 0, bad = false; for (const l of ui.plist) { if (!l.amount) continue; const v = F.toSen(l.amount); if (isNaN(v)) bad = true; else t += v; } $('#plTot', p).textContent = bad ? 'Semak jumlah' : rm(t); };
    const redraw = focusLast => { box.innerHTML = ui.plist.map(rowHtml).join(''); total(); if (focusLast) box.querySelector('.pl-row:last-child [data-f=item]').focus(); };
    box.addEventListener('input', () => { sync(); total(); });
    box.addEventListener('change', e => {
      if (e.target.dataset.f !== 'item') return;
      const r = e.target.closest('.pl-row'), name = e.target.value.trim().toLowerCase(), prev = pastItems.get(name);
      const catSel = r.querySelector('[data-f=category]'), unitSel = r.querySelector('[data-f=unit]');
      if (!catSel.value) catSel.value = prev ? (prev.category || '') : (F.CATEGORIES.find(c => c.toLowerCase() === name) || '');
      if (prev && prev.unit) unitSel.value = prev.unit;
      sync();
    });
    box.addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (!d) return; sync(); ui.plist.splice(Number(d.dataset.del), 1); if (!ui.plist.length) ui.plist.push({}); redraw(); });
    $('#plAdd', p).onclick = () => { sync(); ui.plist.push({ unit: 'kg' }); redraw(true); };
    total(); setTimeout(() => box.querySelector('[data-f=item]').focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      sync();
      const d = f.date.value; if (!F.isValidDate(d) || d > T()) throw new Error('Tarikh tidak sah atau akan datang.');
      const lines = ui.plist.map((l, i) => {
        const amount = l.amount ? F.toSen(l.amount) : 0;
        if (l.amount && isNaN(amount)) throw new Error(`Baris ${i + 1}: jumlah tidak sah.`);
        return { ...l, amount, qty: (l.qty || '').replace(',', '.') };
      });
      const rows = F.buildPurchaseLines(lines, { date: d, note: f.note.value.trim(), groupId: uid(), idFn: uid, nowIso: nowIso() });
      const sumAll = rows.reduce((a, r) => a + r.amount, 0), bal = F.fundBalances(S).AGL;
      if (sumAll > bal && !await ask({ title: 'Modal tidak mencukupi', msg: `Baki Tabung AGL hanya ${rm(bal)}. Jika anda guna wang sendiri, rekodkan juga "Tambah Modal". Simpan senarai ini?`, ok: 'Simpan juga' })) return;
      await DB.write(rows.map(r => ({ store: 'txns', put: r })));
      S.txns = S.txns.concat(rows); ui.plist = null;
      const w = weekWarning(d);
      toast(w ? '✅ Disimpan. ' + w : `✅ ${rows.length} item belian (${rm(sumAll)}) disimpan`, w ? 'warn' : 'ok');
      closeSheet(); render();
    }); };
  });
}

const recSeg = on => `<div class="seg seg3"><button class="${on === 'kos' ? 'on' : ''}" data-act="expTab" data-arg="kos">Belian / Kos</button><button class="${on === 'modal' ? 'on' : ''}" data-act="expTab" data-arg="modal">Tambah Modal</button><button class="${on === 'lain' ? 'on' : ''}" data-act="incomeSheet">Pendapatan Lain</button></div>`;

/** Pendapatan Sampingan — side income such as selling used cooking oil. */
function incomeSheet({ date = T(), edit = null } = {}) {
  const recent = [...new Set(S.txns.filter(t => t.type === 'other_income').sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date)).map(t => t.category).filter(Boolean))];
  const sources = [...new Set([...recent, 'Minyak terpakai'])].slice(0, 6);
  openSheet(`<h3>${edit ? 'Edit pendapatan sampingan' : 'Pendapatan Sampingan'}</h3>
    ${edit ? '' : recSeg('lain')}
    <form id="oif" autocomplete="off">
      <label class="fl">Tarikh<input type="date" name="date" class="inp" value="${edit ? edit.date : date}" max="${T()}" required></label>
      <label class="fl">Sumber pendapatan<input name="src" class="inp" maxlength="40" required list="srclist" value="${esc(edit?.category || '')}" placeholder="cth: Minyak terpakai"></label>
      <datalist id="srclist">${sources.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      ${edit ? '' : `<div class="chips">${sources.map(x => `<button type="button" class="chip" data-src="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}
      <label class="fl">Jumlah diterima</label>${moneyInput('amt', edit ? edit.amount : null)}
      <label class="fl">Catatan <span class="muted">(pilihan)</span><input name="note" class="inp" maxlength="80" value="${esc(edit?.note || '')}" placeholder="cth: 2 tong, dijual kepada pengumpul"></label>
      <div class="note-box small">Dicatat <b>berasingan</b> daripada jualan makanan. Ia termasuk dalam <b>Lebihan Tunai</b> dan <b>agihan mingguan</b>, tetapi tidak dalam purata jualan harian.</div>
      <button class="btn primary big-btn full" type="submit">Simpan</button>
      ${edit ? '<button class="btn danger-o full" type="button" id="oiDel">Padam rekod ini</button>' : ''}
    </form>`, p => {
    const f = $('#oif', p);
    p.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { f.src.value = b.dataset.src; p.querySelectorAll('[data-src]').forEach(x => x.classList.toggle('on', x === b)); f.amt.focus(); });
    if (!edit) setTimeout(() => (f.src.value ? f.amt : f.src).focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const amount = readMoney(f, 'amt'), d = f.date.value, src = f.src.value.trim();
      if (!src) throw new Error('Sila isi sumber pendapatan.');
      if (!F.isValidDate(d) || d > T()) throw new Error('Tarikh tidak sah atau akan datang.');
      const dup = !edit && S.txns.find(t => t.type === 'other_income' && t.date === d && t.amount === amount && t.category === src && Date.now() - Date.parse(t.createdAt || 0) < 120000);
      if (dup && !await ask({ title: 'Rekod serupa?', msg: `${src} ${rm(amount)} pada ${fd(d)} baru sahaja disimpan. Simpan sekali lagi?`, ok: 'Simpan lagi' })) return;
      const t = edit ? { ...edit, date: d, amount, category: src, note: f.note.value.trim(), updatedAt: nowIso() } : { id: uid(), type: 'other_income', fund: null, date: d, amount, category: src, note: f.note.value.trim(), createdAt: nowIso() };
      await putTxn(t);
      const w = weekWarning(d);
      toast(w ? '✅ Disimpan. ' + w : `✅ Pendapatan sampingan ${rm(amount)} disimpan`, w ? 'warn' : 'ok');
      closeSheet(); render();
    }); };
    if (edit) $('#oiDel', p).onclick = () => guarded(async () => { if (await deleteTxnFlow(edit)) { closeSheet(); render(); } });
  });
}

async function deleteTxnFlow(t) {
  const label = { expense: 'Belian', capital_in: 'Tambahan modal', capital_out: 'Pengeluaran modal', withdraw: 'Pengeluaran', deposit: 'Simpanan manual', opening: 'Baki permulaan', other_income: 'Pendapatan sampingan' }[t.type];
  if (!await ask({ title: 'Padam rekod?', msg: `${label} ${rm(t.amount)} pada ${fd(t.date)} akan dipadam dan semua baki dikira semula.`, ok: 'Padam', danger: true })) return false;
  if (t.type === 'withdraw' || t.type === 'capital_out') { /* restoring balance is always safe */ }
  await delTxn(t.id); toast('Rekod dipadam'); return true;
}

function wSheet(fund = null) {
  if (fund) ui.wFund = fund;
  if (!FL().some(f => f.id === ui.wFund)) ui.wFund = FL()[0].id;
  const f0 = ui.wFund, fi = FI(f0), bal = F.fundBalances(S);
  const locked = fi.locked && !fi.withdrawEnabled;
  const needReason = !!fi.locked;
  const tabs = FL().map(f => `<button class="${f0 === f.id ? 'on' : ''}" style="${fvars(f.id)}" data-act="wFund" data-arg="${f.id}">${f.id === 'AGL' ? 'Modal AGL' : esc(short(f.id))}${lockIc(f.id)}</button>`).join('');
  const body = locked
    ? `<div class="locked" style="color:${FC(f0)}">${ICON.lock}<h4>${esc(fi.name)} dikunci</h4><p class="muted">${esc(fi.purpose || 'Simpanan kekal')}. Pengeluaran dimatikan.</p><p class="small muted">Untuk kecemasan sahaja: Tetapan → Senarai Tabung → ${esc(fi.name)} → benarkan pengeluaran kecemasan.</p></div>`
    : `<form id="wf" autocomplete="off">
        <div class="cur">Baki ${esc(fi.name)}: <b>${rm(bal[f0] || 0)}</b></div>
        <label class="fl">Tarikh<input type="date" name="date" class="inp" value="${T()}" max="${T()}" required></label>
        <label class="fl">Jumlah pengeluaran</label>${moneyInput('amt')}
        <label class="fl">Sebab ${needReason ? '<span class="req">(wajib)</span>' : '<span class="muted">(pilihan)</span>'}<input name="reason" class="inp" maxlength="100" placeholder="${f0 === 'AGL' ? 'cth: ambil sebahagian modal' : needReason ? 'cth: kecemasan perubatan' : 'cth: barang dapur, yuran sekolah'}"></label>
        <div class="note-box">${f0 === 'AGL' ? 'Pengeluaran modal <b>bukan</b> belanja perniagaan dan tidak akan dipulihkan secara automatik.' : 'Aplikasi ini hanya merekod. Ia tidak memindahkan wang sebenar.'}</div>
        <button class="btn primary big-btn full" type="submit">Simpan Pengeluaran</button></form>`;
  openSheet(`<h3>Pengeluaran</h3><div class="seg funds3">${tabs}</div>${body}`, p => {
    const f = $('#wf', p); if (!f) return;
    setTimeout(() => f.amt.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const amount = readMoney(f, 'amt'); const d = f.date.value; const reason = f.reason.value.trim();
      if (!F.isValidDate(d) || d > T()) throw new Error('Tarikh tidak sah.');
      const b = F.fundBalances(S)[f0] || 0;
      if (amount > b) throw new Error(`Jumlah melebihi baki ${fi.name} (${rm(b)}).`);
      if (needReason) {
        if (!reason) throw new Error(`Sebab wajib diisi untuk pengeluaran ${fi.name}.`);
        if (!await ask({ title: `Pengeluaran kecemasan ${fi.name}`, msg: `Anda akan mengeluarkan ${rm(amount)} daripada simpanan yang dikunci. Sebab: "${reason}".`, ok: 'Sahkan Pengeluaran', danger: true, typeWord: 'KELUAR' })) return;
      } else if (!await ask({ title: 'Sahkan pengeluaran?', msg: `${rm(amount)} daripada ${fi.name} pada ${fd(d)}.`, ok: 'Sahkan' })) return;
      await putTxn({ id: uid(), type: f0 === 'AGL' ? 'capital_out' : 'withdraw', fund: f0, date: d, amount, reason, createdAt: nowIso() });
      toast(`✅ Pengeluaran ${rm(amount)} direkod`, 'ok'); closeSheet(); render();
    }); };
  });
}

/** Manual saving into a (non-AGL) fund, e.g. money added outside the weekly allocation. */
function depositSheet(id) {
  const fi = FI(id);
  openSheet(`<h3>Tambah Simpanan</h3><p class="muted">${dot(id)}${esc(fi.name)} · baki ${rm(F.fundBalances(S)[id] || 0)}</p>
    <form id="dpf" autocomplete="off">
      <label class="fl">Tarikh<input type="date" name="date" class="inp" value="${T()}" max="${T()}" required></label>
      <label class="fl">Jumlah</label>${moneyInput('amt')}
      <label class="fl">Catatan <span class="muted">(pilihan)</span><input name="note" class="inp" maxlength="80" placeholder="cth: duit tambahan dari gaji"></label>
      <div class="note-box small">Untuk wang yang dimasukkan sendiri (bukan dari jualan). Bahagian mingguan daripada jualan dimasukkan automatik melalui Agihan Mingguan.</div>
      <button class="btn primary big-btn full">Simpan</button></form>`, p => {
    const f = $('#dpf', p); setTimeout(() => f.amt.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const amount = readMoney(f, 'amt'); const d = f.date.value;
      if (!F.isValidDate(d) || d > T()) throw new Error('Tarikh tidak sah.');
      await putTxn({ id: uid(), type: 'deposit', fund: id, date: d, amount, note: f.note.value.trim(), createdAt: nowIso() });
      toast(`✅ ${rm(amount)} dimasukkan ke ${fi.name}`, 'ok'); closeSheet(); render();
    }); };
  });
}

function daySheet(date) {
  const d = F.dayMap(S).get(date);
  const exps = S.txns.filter(t => t.date === date && t.type !== 'opening').sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  const status = d ? (d.status === 'open' ? `<span class="st g">Berniaga</span>` : `<span class="st c">Cuti</span>`) : (date <= T() ? `<span class="st o">Belum direkod</span>` : `<span class="st f">Akan datang</span>`);
  const future = date > T();
  openSheet(`<h3>${fdl(date)}</h3><div class="day-st">${status}${d && d.status === 'open' ? `<b>${rm(d.sales)}</b>` : ''}</div>
    ${future ? '<p class="muted">Tarikh akan datang — rekod hanya boleh dibuat pada atau selepas tarikh ini.</p>' : `
    <form id="df" autocomplete="off"><label class="fl">${d && d.status === 'open' ? 'Edit jualan' : 'Masukkan jualan'}</label>${moneyInput('amt', d && d.status === 'open' ? d.sales : null)}
      <div class="row2"><button class="btn primary" type="submit">Simpan Jualan</button><button class="btn light" type="button" id="dfCuti">Tandakan Cuti</button></div></form>
    <button class="btn gold-o full" data-act="expSheetDate" data-arg="${date}">+ Rekod belian / kos pada tarikh ini</button>
    <button class="btn light full" data-act="incomeSheet" data-arg="${date}">+ Pendapatan sampingan pada tarikh ini</button>`}
    ${F.posStats(S, date, date).items.length ? `<h4 class="sub">Item terjual</h4>${itemsTable(F.posStats(S, date, date).items)}` : ''}
    ${F.ordersOn(S, date, { includeVoid: true }).length ? `<h4 class="sub">Pesanan Kaunter</h4><div class="list">${F.ordersOn(S, date, { includeVoid: true }).sort((a, b) => b.no - a.no).map(orderRow).join('')}</div>` : ''}
    <h4 class="sub">Transaksi hari ini</h4>
    ${exps.length ? `<div class="list">${exps.map(txnRow).join('')}</div>` : '<p class="muted small">Tiada transaksi lain.</p>'}
    ${d && !future ? `<button class="btn danger-o full" id="dfClear">Padam rekod jualan/cuti</button>` : ''}`, p => {
    const f = $('#df', p);
    if (f) {
      f.onsubmit = e => { e.preventDefault(); guarded(async () => { const v = readMoney(f, 'amt', { allowZero: true }); if (await saveSales(date, v)) { closeSheet(); render(); } }); };
      $('#dfCuti', p).onclick = () => guarded(async () => { if (await markCuti(date)) { closeSheet(); render(); } });
    }
    const c = $('#dfClear', p); if (c) c.onclick = () => guarded(async () => { if (await clearDay(date)) { closeSheet(); render(); } });
  });
}

function txnRow(t) {
  const map = {
    expense: [t.item ? `Belian: ${esc(t.item)}${t.qty ? ` <span class="muted">${t.qty} ${esc(t.unit || '')}</span>` : ''}` : 'Belian', t.category || 'Tanpa kategori', -t.amount, 'b'],
    capital_in: ['Tambah modal', 'Tabung AGL', t.amount, 'g'],
    capital_out: ['Keluar modal', 'Tabung AGL' + (t.reason ? ' · ' + t.reason : ''), -t.amount, 'r'],
    withdraw: ['Pengeluaran', FN(t.fund) + (t.reason ? ' · ' + t.reason : ''), -t.amount, 'r'],
    deposit: ['Simpanan manual', FN(t.fund), t.amount, 'g'],
    other_income: ['Pendapatan sampingan', t.category || 'Lain-lain', t.amount, 'g'],
    opening: ['Baki permulaan', FN(t.fund), t.amount, 'g']
  }[t.type];
  return `<div class="li" data-act="editTxn" data-arg="${esc(t.id)}"><div><b>${map[0]}</b><small>${fd(t.date)} · ${esc(map[1])}${t.note ? ' · ' + esc(t.note) : ''}</small></div><span class="amt ${map[3]}">${rm(map[2], { sign: true })}</span></div>`;
}

/* ================================================================== */
/* View: REKOD (calendar)                                              */
/* ================================================================== */
function viewRekod() {
  const t = T(); ui.calMonth = ui.calMonth || F.monthKey(t);
  const ym = ui.calMonth, first = F.monthStart(ym), last = F.monthEnd(ym);
  const ws = S.settings.weekStartDow;
  const dm = F.dayMap(S);
  const expDates = new Set(S.txns.filter(x => x.type === 'expense').map(x => x.date));
  const lead = (F.dow(first) - ws + 7) % 7;
  const heads = Array.from({ length: 7 }, (_, i) => `<div class="ch">${F.DAY_SHORT[(ws + i) % 7]}</div>`).join('');
  let cells = '<div class="cc empty"></div>'.repeat(lead);
  for (const d of F.dateRange(first, last)) {
    const r = dm.get(d); let cls = 'f', amt = '';
    if (r && r.status === 'open') { cls = 'g'; amt = Math.round(r.sales / 100).toLocaleString('en-MY'); }
    else if (r && r.status === 'closed') cls = 'c';
    else if (expDates.has(d)) cls = 'b';
    else if (d <= t && d >= (S.settings.setupDate || '')) cls = 'o';
    cells += `<button class="cc ${cls} ${d === t ? 'today' : ''}" data-act="daySheet" data-arg="${d}"><span>${Number(d.slice(8))}</span>${amt ? `<small>${amt}</small>` : ''}${expDates.has(d) ? '<i class="bd"></i>' : ''}</button>`;
  }
  const st = F.rangeStats(S, first, last, t);
  // transaction list for month
  const rows = [];
  for (const d of S.days.filter(x => x.date >= first && x.date <= last)) rows.push({ date: d.date, k: 0, html: `<div class="li" data-act="daySheet" data-arg="${d.date}"><div><b>${d.status === 'open' ? 'Jualan' : 'Cuti'}</b><small>${fdl(d.date)}</small></div><span class="amt ${d.status === 'open' ? 'g' : 'muted'}">${d.status === 'open' ? rm(d.sales) : '—'}</span></div>` });
  for (const x of S.txns.filter(x => x.date >= first && x.date <= last && x.type !== 'opening')) rows.push({ date: x.date, k: 1, html: txnRow(x) });
  rows.sort((a, b) => b.date.localeCompare(a.date) || a.k - b.k);
  const recFrom = first > (S.settings.setupDate || '') ? first : S.settings.setupDate;
  const unrecNonOp = recFrom > t ? 0 : F.dateRange(recFrom, last < t ? last : t).filter(d => !dm.get(d) && !S.settings.operatingDows.includes(F.dow(d))).length;

  return `<div class="cal-nav"><button class="btn icon" data-act="calMove" data-arg="-1">‹</button><b>${F.fmtMonth(ym)}</b><button class="btn icon" data-act="calMove" data-arg="1">›</button></div>
  <div class="legend cal-leg"><span><i class="lg g"></i>Berniaga</span><span><i class="lg c"></i>Cuti</span><span><i class="lg o"></i>Belum direkod</span><span><i class="lg b"></i>Pembelian stok</span></div>
  <div class="cal">${heads}${cells}</div>
  <p class="small muted center">Sentuh mana-mana tarikh untuk rekod jualan, cuti atau belian.</p>
  <div class="kpis three">${kpi('Jualan', rm(st.sales))}${kpi('Belanja', rm(st.expenses))}${kpi('Berniaga/Cuti', st.opDays + ' / ' + st.closedDays)}</div>
  ${unrecNonOp ? `<button class="btn light full" data-act="bulkCuti">Tandakan ${unrecNonOp} hari bukan-niaga yang belum direkod sebagai Cuti</button>` : ''}
  <div class="row2"><button class="btn primary" data-act="salesSheet" data-arg="${t}">+ Jualan</button><button class="btn gold" data-act="expSheet">+ Belian / Modal</button></div>
  <button class="btn light full" data-act="incomeSheet">+ Pendapatan sampingan</button>
  <h2 class="sec">Transaksi ${F.fmtMonth(ym)}</h2>
  ${rows.length ? `<div class="list card">${rows.map(r => r.html).join('')}</div>` : '<p class="muted center">Tiada rekod bulan ini.</p>'}`;
}

/* ================================================================== */
/* View: TABUNG                                                        */
/* ================================================================== */
function viewTabung() {
  const t = T(), s = S.settings, bal = F.fundBalances(S);
  const proj = F.projectPending(S, t);
  const orphans = F.orphanWeeks(S, t);
  const latest = F.latestAllocation(S);
  if (!F.fundList(S, { all: true }).some(f => f.id === ui.fund)) ui.fund = FL()[0].id;
  const hist = [...S.allocations].sort((a, b) => b.weekId.localeCompare(a.weekId)).slice(0, 10);

  const pendHtml = proj.list.length ? proj.list.map((a, i) => `
    <div class="alloc ${a.ready ? '' : 'est'}">
      <div class="alloc-h"><b>${fd(a.start)} – ${fd(a.end)}</b>${a.ready ? '<span class="pill gold">Menunggu pengesahan</span>' : '<span class="pill">Anggaran · minggu semasa</span>'}</div>
      <div class="alloc-g"><span>Jualan</span><b>${rm(a.sales)}</b>${a.otherIncome ? `<span>Pendapatan sampingan</span><b>${rm(a.otherIncome)}</b>` : ''}<span>Belanja</span><b>${rm(a.expenses)}</b><span>Lebihan Tunai</span><b class="${a.surplus < 0 ? 'neg' : ''}">${rm(a.surplus)}</b></div>
      <div class="bars">${allocBar(a)}</div>
      ${a.ready ? `<button class="btn primary full" data-act="allocReview" data-arg="${a.weekId}" ${i > 0 ? 'disabled' : ''}>${i > 0 ? 'Sahkan minggu sebelumnya dahulu' : 'Semak & Sahkan Agihan'}</button>` : '<p class="small muted">Agihan boleh disahkan pada hari Ahad atau selepas minggu tamat.</p>'}
    </div>`).join('') : '<p class="muted">Tiada agihan tertunda. Semua minggu sudah diagih.</p>';

  const histHtml = hist.length ? hist.map(a => {
    const dr = F.allocationDrift(S, a);
    const inflow = F.allocInflow(a);
    return `<div class="li col"><div class="li-top"><div><b>${fd(a.start)} – ${fd(a.end)}</b><small>Disahkan ${fd(a.confirmedAt.slice(0, 10))} · ${Object.entries(a.pct).map(([k, v]) => `${short(k)} ${v}%`).join(' / ')}</small></div>
      ${latest && latest.weekId === a.weekId ? `<button class="btn tiny danger-o" data-act="allocUndo" data-arg="${a.weekId}">Batal</button>` : ''}</div>
      <div class="hist-g">${Object.keys(inflow).map(k => `<span style="color:${FC(k)};font-weight:700">${esc(short(k))} ${rm(inflow[k])}</span>`).join('')}</div>
      ${dr.changed ? `<div class="alert red small">${ICON.warn}<div>Rekod minggu ini berubah selepas disahkan (jualan ${rm(dr.salesDiff, { sign: true })}, belanja ${rm(dr.expDiff, { sign: true })}${dr.otherDiff ? `, sampingan ${rm(dr.otherDiff, { sign: true })}` : ''}). ${latest.weekId === a.weekId ? 'Tekan Batal dan sahkan semula untuk kira semula.' : 'Batalkan agihan minggu-minggu kemudian dahulu jika mahu kira semula.'}</div></div>` : ''}
    </div>`;
  }).join('') : '<p class="muted small">Belum ada agihan disahkan.</p>';

  return `
  <div class="funds big" style="${fundsCols(FL().length)}">${FL().map(f => fundMini(f.id, bal[f.id])).join('')}</div>
  <h2 class="sec">Agihan Mingguan</h2>
  <p class="small muted">Aturan: (1) pulihkan modal yang digunakan, (2) pastikan Tabung AGL cukup modal minimum, (3) hanya baki positif diagih ${FL().map(f => `${s.pct[f.id] || 0}% ${esc(short(f.id))}`).join(' / ')}.</p>
  ${pctOk() ? '' : `<div class="alert red">${ICON.warn}<div>Peratus agihan tidak berjumlah 100%. Betulkan di Tetapan sebelum mengesahkan agihan.</div></div>`}
  ${orphans.length ? `<div class="alert red">${ICON.warn}<div><b>Rekod lewat dikesan</b> untuk minggu ${orphans.map(fd).join(', ')} (sebelum agihan terakhir). Ia mengubah baki tetapi tidak termasuk dalam agihan. Batalkan agihan minggu kemudian jika mahu ia diagih semula.</div></div>` : ''}
  <div class="card">${pendHtml}</div>
  <div class="seg funds3">${FL().map(f => `<button class="${ui.fund === f.id ? 'on' : ''}" style="${fvars(f.id)}" data-act="fund" data-arg="${f.id}">${esc(short(f.id))}${lockIc(f.id)}</button>`).join('')}</div>
  ${fundDetail(ui.fund, bal, latest)}
  <h2 class="sec">Sejarah Agihan</h2>
  <div class="card list">${histHtml}</div>`;
}

function allocBar(a) {
  const to = F.allocTo(a);
  const parts = [['Pemulihan modal → AGL', a.recovery, '#8a6a12'], ['Tambah modal min. → AGL', a.topup, '#8a6a12'],
    ...Object.keys(to).map(k => [k === 'AGL' ? 'AGL simpanan' : short(k), to[k], FC(k)])];
  return parts.filter(p => p[1]).map(p => `<div class="ab"><span><i class="dot" style="background:${p[2]}"></i>${esc(p[0])}</span><b>${rm(p[1])}</b></div>`).join('') || '<div class="ab muted">Tiada wang untuk diagih.</div>';
}

function fundDetail(f, bal, latest) {
  const s = S.settings;
  const hist = F.fundHistory(S, f).slice(0, 40);
  const histHtml = hist.length ? hist.map(h => `<div class="li"${h.id ? ` data-act="editTxn" data-arg="${esc(h.id)}"` : ''}><div><b>${esc(h.label)}</b><small>${fd(h.date)}</small></div><span class="amt ${h.amount < 0 ? 'r' : 'g'}">${rm(h.amount, { sign: true })}</span></div>`).join('') : '<p class="muted small">Tiada transaksi.</p>';
  let top = '';
  if (f !== 'AGL') {
    const fi = FI(f), b = bal[f] || 0, tgt = fi.target || 0, pc = tgt ? Math.min(100, Math.round(b / tgt * 1000) / 10) : 0;
    const canW = !fi.locked || fi.withdrawEnabled;
    top = `<div class="fd-card dyn" style="${fvars(f)}"><span>${fi.locked ? ICON.lock + ' ' : ''}${esc(fi.name)}${fi.purpose ? ' · ' + esc(fi.purpose) : ''}</span><b>${rm(b)}</b>
      <div class="fd-g"><div><small>Jumlah sumbangan</small>${rm(F.fundContributed(S, f))}</div><div><small>Jumlah pengeluaran</small>${rm(F.fundWithdrawn(S, f))}</div>
      <div><small>Peratus agihan</small>${S.settings.pct[f] || 0}%</div><div><small>Sasaran</small>${tgt ? rm(tgt) : `<span data-act="fundEdit" data-arg="${f}" class="link" style="color:#fff">Tetapkan</span>`}</div></div>
      ${tgt ? `<div class="prog"><i style="width:${pc}%"></i></div><small>${pc}% daripada sasaran${b < tgt ? ' · baki ' + rm(tgt - b) : ' · 🎉 Sasaran tercapai!'}</small>` : ''}
      ${fi.locked ? `<div class="lockline">${fi.withdrawEnabled ? '⚠️ Pengeluaran kecemasan DIBENARKAN (perlu sebab & pengesahan)' : ICON.lock + ' Simpanan dikunci. Pengeluaran dimatikan dan tidak digunakan untuk menampung kerugian.'}</div>` : ''}
      ${fi.archived ? '<div class="lockline">Tabung ini diarkibkan — tidak menerima agihan baharu.</div>' : ''}
      <div class="row2"><button class="btn light" data-act="deposit" data-arg="${f}">+ Tambah Simpanan</button>${canW ? `<button class="btn light" data-act="wSheet" data-arg="${f}">${fi.locked ? 'Pengeluaran Kecemasan' : 'Pengeluaran'}</button>` : `<button class="btn light" data-act="fundEdit" data-arg="${f}">Tetapan tabung</button>`}</div></div>`;
  } else {
    const t = T(), ws = F.weekIdOf(S, t);
    const wkExp = F.expenseTotal(S, ws, F.addDays(ws, 6));
    const unrec = latest ? latest.unrecoveredAfter : 0;
    const surplus = bal.AGL - s.minCapital;
    top = `<div class="fd-card agl"><span>Tabung AGL · Modal perniagaan</span><b>${rm(bal.AGL)}</b>
      <div class="fd-g"><div><small>Modal minimum</small>${rm(s.minCapital)}</div><div><small>${surplus >= 0 ? 'Lebihan atas minimum' : 'Kekurangan modal'}</small><span class="${surplus < 0 ? 'neg' : ''}">${rm(Math.abs(surplus))}</span></div>
      <div><small>Modal digunakan minggu ini (akan dipulihkan)</small>${rm(wkExp)}</div><div><small>Modal belum dipulihkan (minggu lepas)</small>${rm(unrec)}</div>
      <div><small>Jumlah pemulihan modal</small>${rm(F.allocationTotals(S).recovery)}</div><div><small>Simpanan tambahan AGL</small>${rm(F.allocationTotals(S).toAGL)}</div></div>
      ${surplus < 0 ? `<div class="alert red small">${ICON.warn}<div>Modal tidak mencukupi untuk minggu depan. Agihan akan menambah modal dahulu sebelum mengagih kepada Subuh/Salam.</div></div>` : ''}
      <div class="row2"><button class="btn light" data-act="expSheetTab" data-arg="modal">Tambah Modal</button><button class="btn light" data-act="wSheet" data-arg="AGL">Keluar Modal</button></div></div>`;
  }
  return `${top}<h4 class="sub">Sejarah transaksi</h4><div class="card list">${histHtml}</div>`;
}

function allocReview(weekId) {
  const t = T();
  const chk = F.canConfirmWeek(S, weekId, t);
  if (!chk.ok) { info('Tidak boleh sahkan', chk.msg); return; }
  const v = F.validatePct(S.settings.pct); if (!v.ok) { info('Peratus tidak sah', v.msg); return; }
  const a = F.computeAllocation(S, weekId);
  const row = (l, val, cls = '') => `<div class="rv ${cls}"><span>${l}</span><b>${val}</b></div>`;
  openSheet(`<h3>Semak Agihan Minggu</h3><p class="muted">${fdl(a.start)} – ${fdl(a.end)}</p>
    <div class="card rv-card">
      ${row('Jumlah jualan minggu ini', rm(a.sales))}
      ${a.otherIncome ? row('Pendapatan sampingan minggu ini', rm(a.otherIncome)) + row('Jumlah wang masuk', rm(a.cashIn), 'strong') : ''}
      ${row('Belanja perniagaan minggu ini', rm(a.expenses))}
      ${row('Lebihan Tunai', rm(a.surplus), a.surplus < 0 ? 'neg' : 'strong')}
      ${a.unrecoveredBefore ? row('Modal belum dipulihkan (minggu lepas)', rm(a.unrecoveredBefore)) : ''}
    </div>
    <h4 class="sub">Langkah agihan</h4>
    <div class="card rv-card">
      ${row('1. Pemulihan modal → Tabung AGL', rm(a.recovery))}
      ${row('2. Tambah ke modal minimum → Tabung AGL', rm(a.topup))}
      ${row('3. Baki untuk diagih', rm(a.distributable), 'strong')}
      ${Object.keys(a.to).map(k => `<div class="rv"><span style="color:${FC(k)};font-weight:700">&nbsp;&nbsp;• ${k === 'AGL' ? 'Simpanan tambahan AGL' : esc(FN(k))} (${a.pct[k]}%)</span><b>${rm(a.to[k])}</b></div>`).join('')}
      ${row('Jumlah dipulangkan/disimpan ke Tabung AGL', rm(a.totalToAGL), 'strong')}
    </div>
    ${a.unrecoveredAfter ? `<div class="alert red small">${ICON.warn}<div>Jualan tidak cukup untuk memulihkan modal. <b>${rm(a.unrecoveredAfter)}</b> akan dibawa ke minggu depan. Tiada agihan keuntungan minggu ini.</div></div>` : ''}
    ${a.shortfallAfter ? `<div class="alert red small">${ICON.warn}<div>Tabung AGL masih kurang <b>${rm(a.shortfallAfter)}</b> daripada modal minimum selepas agihan.</div></div>` : ''}
    <div class="note-box">Selepas sahkan, <b>pindahkan wang secara manual</b>: ${Object.keys(a.to).filter(k => k !== 'AGL' && a.to[k]).map(k => `${rm(a.to[k])} ke ${esc(FN(k))}, `).join('')}${rm(a.totalToAGL)} kekal/masuk ke Tabung AGL. Aplikasi tidak memindahkan wang sebenar.</div>
    <div class="note-box small">Tabung AGL: ${rm(a.aglBefore)} → <b>${rm(a.aglAfter)}</b> (minimum ${rm(a.minCapital)})</div>
    <button class="btn primary big-btn full" id="arOk">Sahkan Agihan</button>`, p => {
    $('#arOk', p).onclick = () => guarded(async () => {
      const rec = F.confirmAllocation(S, weekId, T(), nowIso());
      await putAlloc(rec);
      closeSheet(); render(); toast('✅ Agihan minggu disahkan', 'ok');
    });
  });
}

async function allocUndo(weekId) {
  const a = S.allocations.find(x => x.weekId === weekId); if (!a) return;
  const latest = F.latestAllocation(S);
  if (latest.weekId !== weekId) { info('Tidak boleh batal', 'Hanya agihan terkini boleh dibatalkan.'); return; }
  const bal = F.fundBalances(S);
  const inflow = F.allocInflow(a);
  const neg = Object.keys(inflow).some(k => (bal[k] || 0) - inflow[k] < 0);
  if (!await ask({ title: 'Batalkan agihan?', msg: `Agihan minggu ${fd(a.start)} – ${fd(a.end)} akan dibatalkan dan boleh dikira semula. ${neg ? 'AMARAN: sebahagian wang sudah dikeluarkan — baki tabung akan menjadi negatif.' : ''} Pastikan anda juga pulangkan wang yang telah dipindahkan secara manual.`, ok: 'Batalkan Agihan', danger: true })) return;
  await delAlloc(weekId); toast('Agihan dibatalkan. Anda boleh sahkan semula.'); render();
}

/* ================================================================== */
/* View: LAPORAN                                                       */
/* ================================================================== */
function viewLaporan() {
  const t = T();
  ui.repMonth = ui.repMonth || F.monthKey(t); ui.repYear = ui.repYear || t.slice(0, 4);
  const mode = ui.repMode;
  const head = `<div class="seg"><button class="${mode === 'bulan' ? 'on' : ''}" data-act="repMode" data-arg="bulan">Bulanan</button><button class="${mode === 'tahun' ? 'on' : ''}" data-act="repMode" data-arg="tahun">Tahunan</button></div>`;
  return head + (mode === 'bulan' ? reportMonth(ui.repMonth) : reportYear(ui.repYear)) + exportBlock();
}

function reportMonth(ym) {
  const t = T(), from = F.monthStart(ym), to = F.monthEnd(ym);
  const st = F.rangeStats(S, from, to, t);
  const wd = F.weekdayStats(S, from, to);
  const bestWd = wd.filter(x => x.n).sort((a, b) => b.avg - a.avg)[0];
  const flows = F.fundFlows(S, from, to);
  const at = F.allocationTotals(S, from, to);
  const dm = F.dayMap(S);
  const days = F.dateRange(from, to);
  const fmt = v => rm(v);
  const daily = barChart({ labels: days.map(d => String(Number(d.slice(8)))), series: [{ name: 'Jualan', color: COLORS.red, values: days.map(d => F.daySales(dm.get(d))) }], fmt, every: 5 });
  const last6 = Array.from({ length: 6 }, (_, i) => F.addMonths(ym, i - 5));
  const sve = barChart({ labels: last6.map(m => F.MONTH_SHORT[Number(m.slice(5)) - 1]), series: [
    { name: 'Jualan', color: COLORS.red, values: last6.map(m => F.salesInRange(S, F.monthStart(m), F.monthEnd(m))) },
    { name: 'Belanja', color: FC('AGL'), values: last6.map(m => F.expenseTotal(S, F.monthStart(m), F.monthEnd(m))) }], fmt });
  const cats = Object.entries(st.byCat).sort((a, b) => b[1] - a[1]);
  const inv = S.settings.inventoryEnabled ? F.inventoryMonth(S, ym) : null;

  return `<div class="cal-nav"><button class="btn icon" data-act="repMove" data-arg="-1">‹</button><b>${F.fmtMonth(ym)}</b><button class="btn icon" data-act="repMove" data-arg="1">›</button></div>
  <div class="kpis">
    ${kpi('Jumlah jualan', rm(st.sales))}${kpi('Belanja perniagaan', rm(st.expenses))}
    ${kpi('Lebihan Tunai', rm(st.surplus), st.otherIncome ? 'Jualan + sampingan − belanja' : 'Jualan − belanja tunai', st.surplus < 0 ? 'bad' : 'good')}
    ${kpi('Pendapatan sampingan', rm(st.otherIncome), st.otherIncome ? Object.keys(st.bySource).length + ' sumber' : 'Tiada bulan ini')}
    ${kpi('Purata / hari berniaga', rm(st.avg))}
    ${kpi('Hari berniaga', String(st.opDays), `Cuti ${st.closedDays} · belum direkod ${st.unrecorded}`)}
    ${kpi('Jualan tertinggi', st.best ? rm(st.best.sales) : '—', st.best ? fdl(st.best.date) : '')}
    ${kpi('Hari terbaik (purata)', bestWd ? F.DAY_NAMES[bestWd.dow] : '—', bestWd ? rm(bestWd.avg) + ' / hari' : '')}
    ${kpi('Pemulihan modal', rm(at.recovery), `${at.count} agihan disahkan`)}
  </div>
  <h2 class="sec">Jualan harian</h2>${daily}
  <h2 class="sec">Jualan vs belanja (6 bulan)</h2>${sve}
  <h2 class="sec">Tabung bulan ini</h2>
  <div class="card table"><div class="tr th"><span>Tabung</span><span>Masuk</span><span>Keluar</span></div>
    ${Object.keys(flows).filter(f => !FI(f).archived || flows[f].in || flows[f].out).map(f => `<div class="tr"><span style="color:${FC(f)};font-weight:700">${esc(FN(f))}</span><span>${rm(flows[f].in)}</span><span>${rm(flows[f].out)}</span></div>`).join('')}</div>
  ${st.otherIncome ? `<h2 class="sec">Pendapatan sampingan ikut sumber</h2><div class="card table">${Object.entries(st.bySource).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="tr two"><span>${esc(c)}</span><span>${rm(v)}</span></div>`).join('')}</div>` : ''}
  ${(() => { const its = F.itemPurchaseStats(S, from, to); return its.length ? `<h2 class="sec">Item belian</h2><div class="card table"><div class="tr th"><span>Item</span><span>Kuantiti</span><span>Jumlah</span></div>${its.slice(0, 15).map(i => `<div class="tr"><span>${esc(i.item)}${i.perUnit ? `<br><small class="muted">${rm(i.perUnit)}/${esc(i.unit)}</small>` : ''}</span><span>${i.qty && !i.mixedUnits ? `${Math.round(i.qty * 100) / 100} ${esc(i.unit)}` : i.count + '×'}</span><span>${rm(i.total)}</span></div>`).join('')}</div>` : ''; })()}
  <h2 class="sec">Belanja ikut kategori</h2>
  <div class="card table">${cats.length ? cats.map(([c, v]) => `<div class="tr two"><span>${esc(c)}</span><span>${rm(v)}</span></div>`).join('') : '<p class="muted small">Tiada belanja.</p>'}</div>
  ${posReportBlock(from, to)}
  ${inv ? inventoryBlock(inv) : ''}
  <button class="btn light full" data-act="print">🖨️ Cetak ringkasan ${F.fmtMonth(ym)}</button>`;
}

function inventoryBlock(inv) {
  return `<h2 class="sec">Inventori (pilihan)</h2><div class="card">
    <form id="invf" autocomplete="off"><div class="rv"><span>Stok awal bulan</span><b>${rm(inv.opening)}</b></div>
    <div class="rv"><span>Belian stok bulan ini</span><b>${rm(inv.purchases)}</b></div>
    <label class="fl">Nilai stok akhir bulan (anggaran)</label>${moneyInput('closing', inv.closing)}
    <button class="btn gold full" type="submit">Simpan stok akhir</button></form>
    ${inv.cogs !== null ? `<div class="rv"><span>Kos barang dijual (COGS)</span><b>${rm(inv.cogs)}</b></div>
      <div class="rv"><span>Belanja operasi lain</span><b>${rm(inv.operating)}</b></div>
      <div class="rv strong"><span>Anggaran untung sebenar</span><b class="${inv.profit < 0 ? 'neg' : ''}">${rm(inv.profit)}</b></div>
      <p class="small muted">Peralatan (${rm(inv.equipment)}) tidak ditolak kerana ia aset. Belian tanpa kategori dianggap stok.</p>` : '<p class="small muted">Masukkan nilai stok akhir untuk melihat anggaran untung.</p>'}</div>`;
}

function reportYear(y) {
  const t = T();
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
  const stats = months.map(m => F.rangeStats(S, F.monthStart(m), F.monthEnd(m), t));
  const tot = F.rangeStats(S, `${y}-01-01`, `${y}-12-31`, t);
  const at = F.allocationTotals(S, `${y}-01-01`, `${y}-12-31`);
  const fmt = v => rm(v);
  const labels = months.map(m => F.MONTH_SHORT[Number(m.slice(5)) - 1]);
  const vm = months.filter(m => F.monthStart(m) <= t), vl = vm.map(m => F.MONTH_SHORT[Number(m.slice(5)) - 1]), vs = stats.slice(0, vm.length);
  const trend = lineChart({ labels: vl, series: [{ name: 'Jualan', color: COLORS.red, values: vs.map(s => s.sales) }, { name: 'Lebihan Tunai', color: COLORS.SALAM, values: vs.map(s => s.surplus) }], fmt, every: vm.length > 6 ? 2 : 1 });
  const ends = vm.map(m => F.fundBalances(S, { upto: F.monthEnd(m) < t ? F.monthEnd(m) : t }));
  const savings = FL().filter(f => f.id !== 'AGL');
  const salam = lineChart({ labels: vl, series: savings.map(f => ({ name: f.name, color: FC(f.id), values: ends.map(b => b[f.id] || 0) })), fmt, every: vm.length > 6 ? 2 : 1 });
  const weeks = Array.from({ length: 12 }, (_, i) => F.addDays(F.weekIdOf(S, t), (i - 11) * 7));
  const agl = lineChart({ labels: weeks.map(w => w.slice(8) + '/' + w.slice(5, 7)), series: [{ name: FN('AGL'), color: FC('AGL'), values: weeks.map(w => { const e = F.addDays(w, 6); return F.fundBalances(S, { upto: e < t ? e : t }).AGL; }) }], fmt, every: 3 });
  const dn = donut({ items: Object.keys(at.to).map(k => ({ label: k === 'AGL' ? FN('AGL') + ' (simpanan)' : FN(k), value: at.to[k], color: FC(k) })), fmt, center: y });
  const wd = F.weekdayStats(S, `${y}-01-01`, `${y}-12-31`);
  const wdChart = barChart({ labels: wd.map(x => F.DAY_SHORT[x.dow]), series: [{ name: 'Purata', color: COLORS.red, values: wd.map(x => x.avg) }], fmt });

  return `<div class="cal-nav"><button class="btn icon" data-act="yearMove" data-arg="-1">‹</button><b>${y}</b><button class="btn icon" data-act="yearMove" data-arg="1">›</button></div>
  <div class="kpis">${kpi('Jualan tahunan', rm(tot.sales))}${kpi('Pendapatan sampingan', rm(tot.otherIncome))}${kpi('Belanja tahunan', rm(tot.expenses))}${kpi('Lebihan Tunai', rm(tot.surplus), '', tot.surplus < 0 ? 'bad' : 'good')}${kpi('Hari berniaga', String(tot.opDays), 'Purata ' + rm(tot.avg))}</div>
  <h2 class="sec">Trend jualan bulanan</h2>${trend}
  <h2 class="sec">Agihan tabung (${y})</h2>${dn}
  <h2 class="sec">Pertumbuhan tabung simpanan</h2>${salam}
  <h2 class="sec">Trend modal Tabung AGL (12 minggu)</h2>${agl}
  <h2 class="sec">Purata jualan ikut hari</h2>${wdChart}
  <h2 class="sec">Prestasi bulanan</h2>
  <div class="card table scroll"><div class="tr th five"><span>Bulan</span><span>Jualan</span><span>Belanja</span><span>Lebihan</span><span>Hari</span></div>
  ${stats.map((s, i) => `<div class="tr five"><span>${labels[i]}</span><span>${rm(s.sales)}</span><span>${rm(s.expenses)}</span><span class="${s.surplus < 0 ? 'neg' : ''}">${rm(s.surplus)}</span><span>${s.opDays}</span></div>`).join('')}</div>
  <div class="card table">${Object.keys(at.to).filter(k => k !== 'AGL').map(k => `<div class="tr two"><span>Jumlah sumbangan ${esc(short(k))}</span><span>${rm(at.to[k])}</span></div>`).join('')}<div class="tr two"><span>Pemulihan modal AGL</span><span>${rm(at.recovery + at.topup)}</span></div><div class="tr two"><span>Simpanan tambahan AGL</span><span>${rm(at.to.AGL || 0)}</span></div></div>`;
}

function exportBlock() {
  return `<h2 class="sec">Eksport</h2><div class="card exp-grid">
    <button class="btn light" data-act="csv" data-arg="txn">📄 Semua transaksi (CSV)</button>
    <button class="btn light" data-act="csv" data-arg="daily">📄 Jualan harian (CSV)</button>
    <button class="btn light" data-act="csv" data-arg="monthly">📄 Ringkasan bulanan (CSV)</button>
    <button class="btn light" data-act="csv" data-arg="alloc">📄 Agihan mingguan (CSV)</button>
    <button class="btn light" data-act="csv" data-arg="orders">📄 Pesanan Kaunter (CSV)</button>
    <p class="small muted">Fail CSV boleh dibuka terus dengan Microsoft Excel atau Google Sheets.</p></div>`;
}

/* ================================================================== */
/* Exports, print, backup & restore                                    */
/* ================================================================== */
function download(name, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const num = sen => (sen / 100).toFixed(2);
function toCSV(rows) { return '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'); }

function exportCSV(kind) {
  const t = T(), stamp = t.replace(/-/g, '');
  let rows, name;
  if (kind === 'orders') {
    rows = [['Tarikh', 'Masa', 'No pesanan', 'Item', 'Kuantiti', 'Harga (RM)', 'Jumlah item (RM)', 'Jumlah pesanan (RM)', 'Bayaran', 'Status']];
    for (const o of [...S.orders].sort((a, b) => a.date.localeCompare(b.date) || a.no - b.no))
      for (const l of o.items) rows.push([fd(o.date), hhmm(o.time), o.no, l.name, l.qty, num(l.price), num(l.price * l.qty), num(o.total), F.PAY_METHODS[o.pay] || o.pay, o.void ? 'Dibatalkan: ' + (o.voidReason || '') : 'OK']);
    name = `AGL-pesanan-kaunter-${stamp}.csv`;
    download(name, toCSV(rows), 'text/csv;charset=utf-8'); toast('Fail CSV dimuat turun', 'ok'); return;
  }
  if (kind === 'txn') {
    rows = [['Tarikh', 'Jenis', 'Tabung', 'Kategori', 'Jumlah (RM)', 'Catatan/Sebab']];
    const all = [];
    for (const d of S.days) all.push([d.date, d.status === 'open' ? 'Jualan' : 'Cuti', '', '', d.status === 'open' ? num(d.sales) : '0.00', '']);
    const tn = { opening: 'Baki permulaan', capital_in: 'Tambah modal', expense: 'Belian/Kos', capital_out: 'Keluar modal', withdraw: 'Pengeluaran', deposit: 'Simpanan manual', other_income: 'Pendapatan sampingan' };
    for (const x of S.txns) all.push([x.date, tn[x.type], x.fund ? FN(x.fund) : '', x.category || '', num(['opening', 'capital_in', 'deposit', 'other_income'].includes(x.type) ? x.amount : -x.amount), [x.item ? `${x.item}${x.qty ? ` ${x.qty} ${x.unit || ''}` : ''}` : '', x.note || x.reason || ''].filter(Boolean).join(' · ')]);
    for (const a of S.allocations) {
      all.push([a.end, 'Agihan: pemulihan modal', 'Tabung AGL', '', num(a.recovery + a.topup), `Minggu ${a.start}`]);
      const to = F.allocTo(a);
      for (const k in to) all.push([a.end, k === 'AGL' ? 'Agihan: simpanan' : 'Agihan', FN(k), '', num(to[k]), `Minggu ${a.start}`]);
    }
    all.sort((a, b) => a[0].localeCompare(b[0]));
    rows = rows.concat(all.map(r => [fd(r[0]), ...r.slice(1)])); name = `AGL-transaksi-${stamp}.csv`;
  } else if (kind === 'daily') {
    rows = [['Tarikh', 'Hari', 'Status', 'Jualan (RM)']];
    for (const d of [...S.days].sort((a, b) => a.date.localeCompare(b.date))) rows.push([fd(d.date), F.DAY_NAMES[F.dow(d.date)], d.status === 'open' ? 'Berniaga' : 'Cuti', num(F.daySales(d))]);
    name = `AGL-jualan-harian-${stamp}.csv`;
  } else if (kind === 'monthly') {
    rows = [['Bulan', 'Jualan (RM)', 'Pendapatan Sampingan (RM)', 'Belanja (RM)', 'Lebihan Tunai (RM)', 'Hari Berniaga', 'Hari Cuti', 'Belum Direkod', 'Purata Sehari (RM)']];
    const firstM = [...S.days.map(d => d.date), ...S.txns.map(x => x.date)].sort()[0];
    if (firstM) for (let m = F.monthKey(firstM); m <= F.monthKey(t); m = F.addMonths(m, 1)) {
      const s = F.rangeStats(S, F.monthStart(m), F.monthEnd(m), t);
      rows.push([F.fmtMonth(m), num(s.sales), num(s.otherIncome), num(s.expenses), num(s.surplus), s.opDays, s.closedDays, s.unrecorded, num(s.avg)]);
    }
    name = `AGL-ringkasan-bulanan-${stamp}.csv`;
  } else {
    const ids = F.fundIds(S, { all: true });
    rows = [['Minggu mula', 'Minggu akhir', 'Jualan', 'Pendapatan sampingan', 'Belanja', 'Lebihan Tunai', 'Pemulihan modal', 'Tambah modal min.', ...ids.map(k => k === 'AGL' ? 'AGL simpanan' : FN(k)), 'Modal belum pulih', 'Peratus', 'Disahkan']];
    for (const a of [...S.allocations].sort((x, y) => x.weekId.localeCompare(y.weekId))) {
      const to = F.allocTo(a);
      rows.push([fd(a.start), fd(a.end), num(a.sales), num(a.otherIncome || 0), num(a.expenses), num(a.surplus), num(a.recovery), num(a.topup), ...ids.map(k => num(to[k] || 0)), num(a.unrecoveredAfter), Object.entries(a.pct).map(([k, v]) => `${short(k)} ${v}%`).join(' / '), fd(a.confirmedAt.slice(0, 10))]);
    }
    name = `AGL-agihan-${stamp}.csv`;
  }
  download(name, toCSV(rows), 'text/csv;charset=utf-8'); toast('Fail CSV dimuat turun', 'ok');
}

function printMonth(ym) {
  const t = T(), from = F.monthStart(ym), to = F.monthEnd(ym), s = S.settings;
  const st = F.rangeStats(S, from, to, t), flows = F.fundFlows(S, from, to), at = F.allocationTotals(S, from, to);
  const bal = F.fundBalances(S, { upto: to < t ? to : t });
  const dm = F.dayMap(S);
  const r = (l, v) => `<tr><td>${l}</td><td class="r">${v}</td></tr>`;
  $('#print').innerHTML = `<h1>${esc(s.businessName.toUpperCase())}</h1><h2>Ringkasan Kewangan Bulanan — ${F.fmtMonth(ym)}</h2>
    <p>Dicetak: ${fd(t)}</p>
    <table>${r('Jumlah jualan', rm(st.sales))}${r('Pendapatan sampingan', rm(st.otherIncome))}${Object.entries(st.bySource).map(([c, v]) => r('&nbsp;&nbsp;• ' + esc(c), rm(v))).join('')}${r('Belanja perniagaan', rm(st.expenses))}${r('<b>Lebihan Tunai</b>', '<b>' + rm(st.surplus) + '</b>')}
    ${r('Hari berniaga / cuti / belum direkod', `${st.opDays} / ${st.closedDays} / ${st.unrecorded}`)}${r('Purata jualan sehari', rm(st.avg))}
    ${r('Jualan tertinggi', st.best ? `${rm(st.best.sales)} (${fd(st.best.date)})` : '-')}${r('Pemulihan modal', rm(at.recovery + at.topup))}</table>
    <h3>Tabung</h3><table><tr><th>Tabung</th><th class="r">Masuk</th><th class="r">Keluar</th><th class="r">Baki akhir</th></tr>
    ${Object.keys(flows).filter(f => !FI(f).archived || bal[f] || flows[f].in || flows[f].out).map(f => `<tr><td>${esc(FN(f))}</td><td class="r">${rm(flows[f].in)}</td><td class="r">${rm(flows[f].out)}</td><td class="r">${rm(bal[f] || 0)}</td></tr>`).join('')}</table>
    <h3>Belanja ikut kategori</h3><table>${Object.entries(st.byCat).map(([c, v]) => r(esc(c), rm(v))).join('') || '<tr><td>Tiada</td></tr>'}</table>
    <h3>Jualan harian</h3><table><tr><th>Tarikh</th><th>Status</th><th class="r">Jualan</th></tr>${F.dateRange(from, to).map(d => { const x = dm.get(d); return x ? `<tr><td>${fdl(d)}</td><td>${x.status === 'open' ? 'Berniaga' : 'Cuti'}</td><td class="r">${x.status === 'open' ? rm(x.sales) : '-'}</td></tr>` : ''; }).join('')}</table>
    <p class="pn">"Lebihan Tunai" = jualan + pendapatan sampingan tolak belanja tunai, bukan semestinya untung bersih perakaunan.</p>`;
  setTimeout(() => window.print(), 100);
}

async function sha256Hex(str) {
  if (!crypto.subtle) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function makeBackup() {
  const settings = { ...S.settings, pinHash: null, pinSalt: null }; // PIN stays on this phone only
  const data = { settings, days: S.days, txns: S.txns, allocations: S.allocations, stock: S.stock, orders: S.orders };
  const body = JSON.stringify(data);
  const pkg = { app: 'AGL-Smart-Finance', format: 1, appVersion: APP_VERSION, exportedAt: nowIso(), counts: { days: S.days.length, txns: S.txns.length, allocations: S.allocations.length }, checksum: await sha256Hex(body), data };
  const name = `AGL-sandaran-${T()}.json`;
  const json = JSON.stringify(pkg);
  const file = new File([json], name, { type: 'application/json' });
  let shared = false;
  if (navigator.canShare && navigator.canShare({ files: [file] }) && await ask({ title: 'Simpan sandaran', msg: 'Kongsi ke Google Drive / WhatsApp / e-mel (disyorkan), atau muat turun ke telefon?', ok: 'Kongsi', cancel: 'Muat turun' })) {
    try { await navigator.share({ files: [file], title: name }); shared = true; } catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!shared) download(name, json, 'application/json');
  S.settings.lastBackup = nowIso(); await saveSettings();
  toast('💾 Sandaran dibuat: ' + name, 'ok'); render();
}

async function restoreBackup(file) {
  let pkg;
  try { pkg = JSON.parse(await file.text()); } catch { throw new Error('Fail tidak boleh dibaca. Pastikan ia fail sandaran .json AGL.'); }
  if (pkg.app !== 'AGL-Smart-Finance' || !pkg.data) throw new Error('Ini bukan fail sandaran AGL.');
  if (pkg.format > 1) throw new Error('Sandaran ini dari versi aplikasi lebih baharu. Kemas kini aplikasi dahulu.');
  if (pkg.checksum) { const h = await sha256Hex(JSON.stringify(pkg.data)); if (h && h !== pkg.checksum) throw new Error('Sandaran rosak atau telah diubah (checksum tidak sepadan).'); }
  const errs = F.validateBackupData(pkg.data);
  if (errs.length) throw new Error('Sandaran tidak sah: ' + errs.join(' '));
  const d = pkg.data, dates = [...d.days.map(x => x.date), ...d.txns.map(x => x.date)].sort();
  const ok = await ask({ title: 'Pulihkan sandaran?', danger: true, ok: 'Gantikan semua data', typeWord: 'PULIH',
    html: `<div class="note-box small">Sandaran: <b>${fd(pkg.exportedAt.slice(0, 10))}</b><br>${d.days.length} rekod hari · ${d.txns.length} transaksi · ${d.allocations.length} agihan · ${(d.orders || []).length} pesanan kaunter<br>Tempoh: ${dates.length ? fd(dates[0]) + ' – ' + fd(dates[dates.length - 1]) : '-'}</div><p><b>Semua data sedia ada dalam telefon ini akan diganti.</b> Buat sandaran data semasa dahulu jika perlu.</p>` });
  if (!ok) return;
  const settings = { ...F.normalizeSettings(d.settings), pinHash: S.settings.pinHash, pinSalt: S.settings.pinSalt, pinLen: S.settings.pinLen, lastBackup: pkg.exportedAt };
  await DB.replaceAll({ days: d.days, txns: d.txns, allocations: d.allocations, stock: d.stock, orders: d.orders || [], kv: [{ key: 'settings', value: settings }] });
  await loadState(); ui.view = 'utama'; closeSheet(); render(); toast('✅ Data berjaya dipulihkan', 'ok');
}

function pickFile(accept, cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
  i.onchange = () => { if (i.files[0]) guarded(() => cb(i.files[0])); }; i.click();
}

/* ================================================================== */
/* PIN (interface lock only — not encryption)                          */
/* ================================================================== */
async function hashPin(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function showLock() {
  ui.locked = true; let pin = ''; let fails = 0, until = 0;
  const root = $('#lock'); root.classList.add('open');
  const draw = (msg = 'Masukkan PIN') => {
    root.innerHTML = `<div class="lock-in"><div class="logo-badge lg">${esc(S.settings.shortName || 'AGL')}</div><h2>${esc(S.settings.businessName)}</h2><p id="lmsg">${msg}</p>
      <div class="pin-dots">${Array.from({ length: 6 }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>
      <button class="link small" id="forgot">Lupa PIN?</button></div>`;
    root.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
      const k = b.dataset.k;
      if (Date.now() < until) { draw(`Tunggu ${Math.ceil((until - Date.now()) / 1000)} saat`); return; }
      if (k === '⌫') pin = pin.slice(0, -1); else if (k === '✓') return check(); else if (pin.length < 6) pin += k;
      draw(); if (pin.length === (S.settings.pinLen || 4)) check();
    });
    $('#forgot').onclick = () => info('Lupa PIN', '', '<p>PIN tidak boleh dipulihkan. Pilihan: kosongkan data laman ini dalam tetapan Chrome (semua rekod dalam telefon akan hilang), kemudian pulihkan daripada fail sandaran .json terakhir anda. PIN tidak termasuk dalam sandaran.</p>');
  };
  const check = async () => {
    if (await hashPin(pin, S.settings.pinSalt) === S.settings.pinHash) { ui.locked = false; root.classList.remove('open'); root.innerHTML = ''; render(); return; }
    fails++; pin = ''; if (fails >= 5) { until = Date.now() + 30000; fails = 0; draw('Terlalu banyak cubaan. Tunggu 30 saat.'); } else draw('PIN salah. Cuba lagi.');
  };
  draw();
}

/* ================================================================== */
/* View: TETAPAN                                                       */
/* ================================================================== */
function viewTetapan() {
  const s = S.settings, hasAlloc = S.allocations.length > 0;
  const opening = S.txns.filter(t => t.type === 'opening' || (t.type === 'capital_in' && t.initial));
  const persisted = ui.persisted ? '✅ Storan kekal diaktifkan' : '⚠️ Storan kekal belum disahkan oleh pelayar';
  const fx = (s.fixedExpenses || []).map(f => `<div class="li"><div><b>${esc(f.name)}</b><small>${esc(f.category)} · hari ${f.day} setiap bulan · mula ${F.fmtMonth(f.startMonth)}</small></div><span class="amt">${rm(f.amount)}</span><button class="btn tiny ${f.active ? 'light' : 'gold-o'}" data-act="fxToggle" data-arg="${f.id}">${f.active ? 'Henti' : 'Aktif'}</button><button class="btn tiny danger-o" data-act="fxDel" data-arg="${f.id}">✕</button></div>`).join('');
  return `
  <h2 class="sec">Perniagaan</h2>
  <form class="card" id="setBiz" autocomplete="off">
    <label class="fl">Nama perniagaan<input class="inp" name="name" value="${esc(s.businessName)}" maxlength="40" required></label>
    <label class="fl">Nama pendek<input class="inp" name="short" value="${esc(s.shortName)}" maxlength="5" required></label>
    <div class="row2 logo-row">${s.logo ? `<img src="${s.logo}" class="logo-img lg" alt="logo">` : `<div class="logo-badge lg">${esc(s.shortName)}</div>`}<div><button type="button" class="btn light" data-act="logo">Tukar logo</button>${s.logo ? '<button type="button" class="btn ghost" data-act="logoDel">Buang</button>' : ''}</div></div>
    <button class="btn primary full">Simpan</button></form>

  <h2 class="sec">Peratus agihan tabung</h2>
  <form class="card" id="setPct" autocomplete="off">
    ${FL().map(f => `<label class="pct"><span style="color:${FC(f.id)}">${esc(f.name)}</span><input class="inp" name="${f.id}" inputmode="decimal" value="${s.pct[f.id] || 0}"><em>%</em></label>`).join('')}
    <div class="pct-total" id="pctTot"></div>
    <p class="small muted">Perubahan hanya digunakan untuk agihan akan datang. Agihan yang sudah disahkan kekal dengan peratus asal.</p>
    <button class="btn primary full">Simpan peratus</button></form>

  <h2 class="sec">Modal & simpanan</h2>
  <form class="card" id="setCap" autocomplete="off">
    <label class="fl">Modal perniagaan minimum untuk minggu depan</label>${moneyInput('min', s.minCapital)}
    <p class="small muted">Sasaran simpanan setiap tabung boleh ditetapkan di Senarai Tabung.</p>
    <button class="btn primary full">Simpan</button></form>

  <h2 class="sec">Minggu & hari berniaga</h2>
  <form class="card" id="setWeek">
    <label class="fl">Minggu kewangan bermula pada
      <select class="inp" name="wsd" ${hasAlloc ? 'disabled' : ''}><option value="1" ${s.weekStartDow === 1 ? 'selected' : ''}>Isnin (Isnin–Ahad)</option><option value="0" ${s.weekStartDow === 0 ? 'selected' : ''}>Ahad (Ahad–Sabtu)</option></select></label>
    ${hasAlloc ? '<p class="small muted">Tidak boleh ditukar selepas agihan pertama disahkan (untuk mengelakkan pengiraan berganda).</p>' : ''}
    <label class="fl">Hari biasa berniaga <span class="muted">(panduan sahaja — tidak dipaksa)</span></label>
    <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="chip ck"><input type="checkbox" name="od" value="${d}" ${s.operatingDows.includes(d) ? 'checked' : ''}>${F.DAY_NAMES[d]}</label>`).join('')}</div>
    <button class="btn primary full">Simpan</button></form>

  <h2 class="sec">Belanja bulanan tetap (pilihan)</h2>
  <div class="card">${fx ? `<div class="list">${fx}</div>` : '<p class="small muted">Contoh: sewa tapak bulanan. Direkod automatik sebagai belanja setiap bulan.</p>'}
    <form id="setFx" autocomplete="off" class="fx-form">
      <input class="inp" name="name" placeholder="Nama (cth: Sewa tapak)" maxlength="40" required>
      <select class="inp" name="cat">${F.CATEGORIES.map(c => `<option ${c === 'Sewa tapak' ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      ${moneyInput('amt')}
      <label class="fl">Hari dalam bulan<input class="inp" name="day" type="number" inputmode="numeric" min="1" max="31" value="1" required></label>
      <button class="btn gold full">+ Tambah belanja tetap</button></form></div>

  <h2 class="sec">Paparan</h2>
  <form class="card" id="setView">
    <label class="fl">Format tarikh<select class="inp" name="df"><option value="dmy" ${s.dateFormat === 'dmy' ? 'selected' : ''}>27/11/2026</option><option value="long" ${s.dateFormat === 'long' ? 'selected' : ''}>27 Nov 2026</option></select></label>
    <label class="fl">Mata wang<select class="inp" disabled><option>Ringgit Malaysia (RM), 2 tempat perpuluhan</option></select></label>
    <label class="fl">Tema<select class="inp" name="theme"><option value="auto" ${s.theme === 'auto' ? 'selected' : ''}>Ikut telefon</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>Cerah</option><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Gelap</option></select></label>
    <button class="btn primary full">Simpan</button></form>

  <h2 class="sec">Kaunter (POS) & Menu</h2>
  <div class="card">
    <label class="toggle"><input type="checkbox" id="posOn" ${s.posEnabled ? 'checked' : ''}><span>Guna mod Kaunter di skrin Utama</span></label>
    <label class="toggle"><input type="checkbox" id="qOn" ${s.queueEnabled ? 'checked' : ''}><span>Guna Giliran (pesanan menunggu → Selesai) & "bayar nanti"</span></label>
    <div class="list">${(s.menu || []).map(m => `<div class="li" data-act="menuEdit" data-arg="${m.id}"><div><b>${esc(m.name)}${m.hidden ? ' <span class="pill">Tersembunyi</span>' : ''}</b><small>${esc(m.cat || 'Lain-lain')}</small></div><span class="amt">${rm(m.price)}</span></div>`).join('') || '<p class="small muted">Belum ada item menu.</p>'}</div>
    <button class="btn gold full" data-act="menuNew">+ Tambah item menu</button>
    <label class="fl">Pilihan cepat <span class="muted">(tanpa harga — cth. Pedas, Tak gunting)</span></label>
    <div class="chips">${(s.quickTags || []).map(t => `<span class="chip tagedit">${esc(t)} <button class="x" data-act="tagDel" data-arg="${esc(t)}" aria-label="Buang">✕</button></span>`).join('') || '<span class="small muted">Tiada.</span>'}</div>
    <form id="setTag" class="tag-form" autocomplete="off"><input class="inp" name="tag" maxlength="20" placeholder="Tambah pilihan (cth: Kurang garam)"><button class="btn light">+ Tambah</button></form>
    <p class="small muted">Tukar harga hanya memberi kesan kepada pesanan baharu. Pesanan lama kekal dengan harga asal.</p></div>

  <h2 class="sec">Senarai Tabung</h2>
  <div class="card list">${F.fundList(S, { all: true }).map(f => `<div class="li" data-act="fundEdit" data-arg="${f.id}"><div><b>${dot(f.id)}${esc(f.name)}${lockIc(f.id)}${f.archived ? ' <span class="pill">Arkib</span>' : ''}</b><small>${esc(f.purpose || '')}${f.archived ? '' : ' · ' + (s.pct[f.id] || 0) + '% agihan'}${f.target ? ' · sasaran ' + rm(f.target) : ''}</small></div><span class="amt">${rm(F.fundBalances(S)[f.id] || 0)}</span></div>`).join('')}
    <button class="btn gold full" data-act="fundNew">+ Tambah Tabung</button>
    <p class="small muted">Sentuh tabung untuk tukar nama, warna, sasaran, kunci atau arkib. Selepas menambah tabung, laraskan peratus agihan supaya jumlahnya 100%.</p></div>

  <h2 class="sec">Inventori (pilihan)</h2>
  <form class="card" id="setInv">
    <label class="toggle"><input type="checkbox" name="on" ${s.inventoryEnabled ? 'checked' : ''}><span>Aktifkan anggaran untung berdasarkan stok</span></label>
    <label class="fl">Nilai stok permulaan</label>${moneyInput('open', s.openingStock)}
    <p class="small muted">Mod biasa menggunakan perakaunan tunai. Inventori hanya untuk anggaran untung bulanan di Laporan.</p>
    <button class="btn primary full">Simpan</button></form>

  <h2 class="sec">Baki permulaan</h2>
  <div class="card list">${opening.map(txnRow).join('') || '<p class="small muted">Tiada.</p>'}<p class="small muted">Sentuh untuk edit. Tarikh mula: ${fd(s.setupDate)}</p></div>

  <h2 class="sec">Keselamatan (PIN)</h2>
  <div class="card"><p class="small">${s.pinHash ? '✅ PIN aktif.' : 'PIN belum ditetapkan.'}</p>
    <div class="note-box small"><b>Had keselamatan PIN:</b> PIN ini hanya mengunci paparan aplikasi daripada dilihat orang lain. Ia <b>tidak menyulitkan (encrypt)</b> pangkalan data. Sesiapa yang mempunyai akses penuh kepada telefon tidak berkunci atau alat pembangun pelayar masih boleh membaca data. Gunakan kunci skrin telefon untuk perlindungan sebenar.</div>
    <div class="row2"><button class="btn light" data-act="pinSet">${s.pinHash ? 'Tukar PIN' : 'Tetapkan PIN'}</button>${s.pinHash ? '<button class="btn danger-o" data-act="pinDel">Buang PIN</button>' : ''}</div></div>

  <h2 class="sec">Sandaran & pemulihan</h2>
  <div class="card">
    <p class="small">Sandaran terakhir: <b>${s.lastBackup ? fd(s.lastBackup.slice(0, 10)) : 'Belum pernah'}</b></p>
    <p class="small">${persisted}</p>
    <div class="row2"><button class="btn primary" data-act="backup">💾 Buat sandaran</button><button class="btn light" data-act="restore">📂 Pulihkan</button></div>
    <button class="btn light full" data-act="csv" data-arg="txn">📄 Eksport transaksi (CSV)</button>
    <div class="note-box small"><b>Penting:</b> Data disimpan dalam pelayar telefon ini sahaja. Data boleh <b>hilang</b> jika anda "Clear data/storage" Chrome, menyahpasang Chrome, atau tukar telefon. Buat sandaran sekurang-kurangnya seminggu sekali dan simpan fail .json di Google Drive / WhatsApp sendiri. Untuk tukar telefon: buat sandaran → buka aplikasi di telefon baharu → Pulihkan.</div></div>

  <h2 class="sec">Data</h2>
  <div class="card">
    ${s.demo ? '<button class="btn gold full" data-act="clearDemo">🧹 Kosongkan data demo & mula guna sebenar</button>' : ''}
    <button class="btn danger-o full" data-act="wipe">Padam SEMUA data</button></div>
  <p class="foot">AGL Smart Finance v${APP_VERSION} · Peribadi: tiada data dihantar ke mana-mana pelayan · Waktu: Asia/Kuala_Lumpur</p>`;
}

function bindSettingsForms() {
  if (ui.view !== 'tetapan') return;
  const s = S.settings;
  const tf = $('#setTag');
  if (tf) tf.onsubmit = e => { e.preventDefault(); guarded(async () => {
    const t = tf.tag.value.trim(); if (!t) return;
    if ((s.quickTags || []).some(x => x.toLowerCase() === t.toLowerCase())) throw new Error('Pilihan itu sudah ada.');
    s.quickTags = [...(s.quickTags || []), t]; await saveSettings(); render(); toast(`✅ Pilihan "${t}" ditambah`, 'ok');
  }); };
  const qo = $('#qOn'); if (qo) qo.onchange = () => guarded(async () => { s.queueEnabled = qo.checked; await saveSettings(); toast(qo.checked ? 'Giliran diaktifkan' : 'Giliran dimatikan', 'ok'); });
  const po = $('#posOn'); if (po) po.onchange = () => guarded(async () => { s.posEnabled = po.checked; await saveSettings(); toast(po.checked ? 'Mod Kaunter diaktifkan' : 'Mod Kaunter dimatikan', 'ok'); });
  const on = (id, fn, after) => { const f = $(id); if (f) f.onsubmit = e => { e.preventDefault(); guarded(async () => { await fn(f); await saveSettings(); if (after) await after(); toast('✅ Tetapan disimpan', 'ok'); applyTheme(); render(); }); }; };
  on('#setBiz', f => { s.businessName = f.name.value.trim() || 'Ayam Gunting Ledang'; s.shortName = f.short.value.trim().toUpperCase() || 'AGL'; });
  const pf = $('#setPct');
  const ids = F.fundIds(S);
  const upd = () => { const p = Object.fromEntries(ids.map(k => [k, Number(String(pf[k].value).replace(',', '.'))])); const v = F.validatePct(p, ids); $('#pctTot').innerHTML = v.ok ? '✅ Jumlah 100%' : `<span class="neg">${esc(v.msg)}</span>`; return { p, v }; };
  pf.oninput = upd; upd();
  on('#setPct', () => { const { p, v } = upd(); if (!v.ok) throw new Error(v.msg); for (const f of F.fundList(S, { all: true })) if (f.archived) p[f.id] = 0; s.pct = p; });
  on('#setCap', f => { s.minCapital = readMoney(f, 'min', { allowZero: true }); });
  on('#setWeek', f => {
    if (!S.allocations.length) s.weekStartDow = Number(f.wsd.value);
    s.operatingDows = [...f.querySelectorAll('[name=od]:checked')].map(x => Number(x.value));
  });
  on('#setView', f => { s.dateFormat = f.df.value; s.theme = f.theme.value; });
  on('#setInv', f => { s.inventoryEnabled = f.on.checked; s.openingStock = readMoney(f, 'open', { allowZero: true }); });
  on('#setFx', f => {
    const amount = readMoney(f, 'amt'); const day = Math.min(31, Math.max(1, Number(f.day.value) || 1)); const t = T();
    s.fixedExpenses = [...(s.fixedExpenses || []), { id: uid(), name: f.name.value.trim(), category: f.cat.value, amount, day, startMonth: fxStart(day), active: true }];
  }, applyFixedExpenses);
}
/** First month for a new/re-activated fixed expense — never back-dated. */
function fxStart(day) { const t = T(); return day >= Number(t.slice(8)) ? F.monthKey(t) : F.addMonths(F.monthKey(t), 1); }

async function setPinFlow() {
  if (!crypto.subtle) { info('PIN tidak tersedia', 'PIN memerlukan sambungan HTTPS. Buka aplikasi melalui alamat https.'); return; }
  openSheet(`<h3>Tetapkan PIN</h3><form id="pinf" autocomplete="off">
    <label class="fl">PIN baharu (4–6 digit)<input class="inp" name="p1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" required></label>
    <label class="fl">Ulang PIN<input class="inp" name="p2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" required></label>
    <div class="note-box small">PIN hanya mengunci paparan; ia bukan penyulitan data. Jika lupa PIN, data hanya boleh dipulihkan daripada fail sandaran.</div>
    <button class="btn primary full">Simpan PIN</button></form>`, p => {
    const f = $('#pinf', p);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      if (!/^\d{4,6}$/.test(f.p1.value)) throw new Error('PIN mesti 4 hingga 6 digit.');
      if (f.p1.value !== f.p2.value) throw new Error('PIN tidak sepadan.');
      const salt = uid(); S.settings.pinSalt = salt; S.settings.pinHash = await hashPin(f.p1.value, salt); S.settings.pinLen = f.p1.value.length;
      await saveSettings(); closeSheet(); render(); toast('🔒 PIN ditetapkan', 'ok');
    }); };
  });
}

function fundSheet(id = null) {
  const isNew = !id, fi = isNew ? { name: '', purpose: '', color: ui.newColor || F.FUND_COLORS[(S.settings.funds.length - 3) % F.FUND_COLORS.length], locked: false, withdrawEnabled: true, target: 0 } : { ...FI(id) };
  const isAGL = id === 'AGL';
  const bal = isNew ? 0 : (F.fundBalances(S)[id] || 0);
  const used = !isNew && (S.txns.some(t => t.fund === id) || S.allocations.some(a => (F.allocTo(a)[id] || 0) > 0));
  let color = fi.color;
  openSheet(`<h3>${isNew ? 'Tambah Tabung' : 'Edit ' + esc(fi.name)}</h3>
    <form id="fsf" autocomplete="off">
      <label class="fl">Nama tabung<input class="inp" name="name" maxlength="28" required value="${esc(fi.name)}" placeholder="cth: Tabung Raya"></label>
      <label class="fl">Tujuan <span class="muted">(pilihan)</span><input class="inp" name="purpose" maxlength="60" value="${esc(fi.purpose || '')}" placeholder="cth: Persiapan Hari Raya"></label>
      ${isAGL ? '' : `<label class="fl">Warna</label><div class="colors">${F.FUND_COLORS.concat(id === 'SUBUH' || id === 'SALAM' ? [fi.color] : []).filter((c, i, a) => a.indexOf(c) === i).map(c => `<button type="button" class="sw ${c === color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="warna"></button>`).join('')}</div>`}
      ${isNew ? `<label class="fl">Baki sedia ada <span class="muted">(jika ada)</span></label>${moneyInput('open', 0)}` : ''}
      ${isAGL ? '' : `<label class="fl">Sasaran simpanan <span class="muted">(pilihan)</span></label>${moneyInput('target', fi.target || 0)}`}
      ${isAGL ? '<p class="small muted">Tabung AGL ialah modal perniagaan — tidak boleh dikunci atau diarkib.</p>' : `
      <label class="toggle"><input type="checkbox" name="locked" ${fi.locked ? 'checked' : ''}><span>${ICON.lock} Kunci sebagai simpanan kekal (seperti Tabung Salam)</span></label>
      <label class="toggle sub" id="weRow" ${fi.locked ? '' : 'hidden'}><input type="checkbox" name="we" ${fi.locked && fi.withdrawEnabled ? 'checked' : ''}><span>Benarkan pengeluaran kecemasan (perlu sebab & pengesahan)</span></label>`}
      ${isNew ? '<div class="note-box small">Tabung baharu bermula dengan 0% agihan. Selepas simpan, laraskan peratus di <b>Tetapan → Peratus agihan tabung</b> supaya jumlahnya 100%.</div>' : ''}
      <button class="btn primary big-btn full">${isNew ? 'Tambah Tabung' : 'Simpan'}</button>
      ${!isNew && !isAGL ? (fi.archived ? '<button type="button" class="btn light full" id="fsArc">Aktifkan semula tabung</button>' : '<button type="button" class="btn danger-o full" id="fsArc">Arkibkan tabung</button>') : ''}
      ${!isNew && !isAGL && !fi.builtin && !used ? '<button type="button" class="btn danger-o full" id="fsDel">Padam tabung</button>' : ''}
    </form>`, p => {
    const f = $('#fsf', p);
    p.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); });
    if (f.locked) f.locked.onchange = () => { $('#weRow', p).hidden = !f.locked.checked; };
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const s = S.settings, name = f.name.value.trim();
      if (!name) throw new Error('Nama tabung wajib diisi.');
      if (s.funds.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) throw new Error('Nama tabung sudah digunakan.');
      const upd = { name, purpose: f.purpose.value.trim() };
      if (!isAGL) {
        upd.color = color; upd.target = readMoney(f, 'target', { allowZero: true });
        upd.locked = f.locked.checked; const we = upd.locked ? f.we.checked : true;
        if (upd.locked && we && !(fi.locked && fi.withdrawEnabled)) {
          if (!await ask({ title: 'Benarkan pengeluaran kecemasan?', msg: `${name} ialah simpanan kekal. Setiap pengeluaran akan memerlukan sebab dan pengesahan tambahan.`, ok: 'Benarkan', danger: true, typeWord: 'BENAR' })) return;
        }
        upd.withdrawEnabled = we;
      }
      if (isNew) {
        const nid = F.newFundId(S); const open = readMoney(f, 'open', { allowZero: true });
        s.funds = [...s.funds, { id: nid, ...upd }]; s.pct = { ...s.pct, [nid]: 0 };
        await saveSettings();
        if (open) await putTxn({ id: uid(), type: 'opening', fund: nid, date: T(), amount: open, createdAt: nowIso() });
        closeSheet(); ui.view = 'tetapan'; render(); toast(`✅ ${name} ditambah. Laraskan peratus agihan supaya 100%.`, 'ok');
        setTimeout(() => $('#setPct')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
      } else {
        s.funds = s.funds.map(x => x.id === id ? { ...x, ...upd } : x);
        await saveSettings(); closeSheet(); render(); toast('✅ Tabung dikemas kini', 'ok');
      }
    }); };
    const arc = $('#fsArc', p);
    if (arc) arc.onclick = () => guarded(async () => {
      const s = S.settings;
      if (!fi.archived) {
        if (bal !== 0) throw new Error(`Baki ${fi.name} masih ${rm(bal)}. Keluarkan atau pindahkan baki dahulu sebelum arkib.`);
        if (!await ask({ title: `Arkibkan ${fi.name}?`, msg: `Tabung ini tidak akan menerima agihan baharu (${s.pct[id] || 0}% akan dibuang). Sejarah kekal. Selepas ini, laraskan semula peratus supaya jumlah 100%.`, ok: 'Arkibkan', danger: true })) return;
        s.funds = s.funds.map(x => x.id === id ? { ...x, archived: true } : x); s.pct = { ...s.pct, [id]: 0 };
        if (ui.fund === id) ui.fund = 'AGL';
      } else s.funds = s.funds.map(x => x.id === id ? { ...x, archived: false } : x);
      await saveSettings(); closeSheet(); ui.view = 'tetapan'; render();
      toast(fi.archived ? 'Tabung diaktifkan semula (0%). Laraskan peratus.' : 'Tabung diarkibkan. Laraskan peratus supaya 100%.', 'warn');
    });
    const del = $('#fsDel', p);
    if (del) del.onclick = () => guarded(async () => {
      if (!await ask({ title: `Padam ${fi.name}?`, msg: 'Tabung ini belum mempunyai sebarang transaksi dan akan dipadam.', ok: 'Padam', danger: true })) return;
      const s = S.settings; s.funds = s.funds.filter(x => x.id !== id); const pct = { ...s.pct }; delete pct[id]; s.pct = pct;
      await saveSettings(); closeSheet(); render(); toast('Tabung dipadam');
    });
  });
}

function editOpening(t) {
  openSheet(`<h3>Edit baki permulaan</h3><p class="muted">${esc(FN(t.fund))}${t.initial ? ' · Modal permulaan' : ''}</p>
    <form id="obf" autocomplete="off">${moneyInput('amt', t.amount)}<div class="note-box small">Semua baki akan dikira semula. Agihan yang sudah disahkan tidak berubah.</div><button class="btn primary full">Simpan</button></form>`, p => {
    const f = $('#obf', p);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => { await putTxn({ ...t, amount: readMoney(f, 'amt', { allowZero: true }), updatedAt: nowIso() }); closeSheet(); render(); toast('✅ Dikemas kini', 'ok'); }); };
  });
}

/* ================================================================== */
/* Kaunter (POS)                                                       */
/* ================================================================== */
const hhmm = iso => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: F.TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso)); } catch { return ''; } };
const cartTotal = () => F.cartTotal(ui.cart);
const tagTxt = l => l.tags && l.tags.length ? ' — ' + l.tags.join(', ') : '';
const cleanLine = l => ({ mid: l.mid, name: l.name, price: l.price, qty: l.qty, ...(l.tags && l.tags.length ? { tags: [...l.tags] } : {}) });
const cartQty = () => ui.cart.reduce((a, l) => a + l.qty, 0);

function viewKaunter() {
  const t = T(), s = S.settings;
  const menu = (s.menu || []).filter(m => !m.hidden);
  const cats = ['Semua', ...new Set(menu.map(m => m.cat || 'Lain-lain'))];
  if (!cats.includes(ui.kCat)) ui.kCat = 'Semua';
  const list = menu.filter(m => ui.kCat === 'Semua' || (m.cat || 'Lain-lain') === ui.kCat);
  const today = F.posDayTotal(S, t), all = F.ordersOn(S, t, { includeVoid: true }).sort((a, b) => b.no - a.no);
  const queue = F.queueOrders(S);
  if (!s.queueEnabled && ui.kTab === 'queue') ui.kTab = 'menu';
  const inCart = id => ui.cart.filter(l => l.mid === id).reduce((n, l) => n + l.qty, 0);
  const top = `<div class="k-top"><div><b>🧾 Kaunter</b><small>${fdl(t)}</small></div><div class="k-sum"><small>Jualan hari ini</small><b>${rm(today)}</b><small>${F.ordersOn(S, t).length} pesanan</small></div></div>
    <div class="seg seg3"><button class="${ui.kTab === 'menu' ? 'on' : ''}" data-act="kTab" data-arg="menu">Menu</button>${s.queueEnabled ? `<button class="${ui.kTab === 'queue' ? 'on' : ''} ${queue.length ? 'has-q' : ''}" data-act="kTab" data-arg="queue">Giliran (${queue.length})</button>` : ''}<button class="${ui.kTab === 'orders' ? 'on' : ''}" data-act="kTab" data-arg="orders">Pesanan (${all.length})</button></div>`;
  if (ui.kTab === 'queue') return top + (queue.length ? `<div class="q-list">${queue.map(queueCard).join('')}</div><p class="small muted center">Siapkan ikut turutan. Pesanan paling lama di atas.</p>` : '<div class="card center"><p><b>Tiada pesanan menunggu 👍</b></p><p class="small muted">Pesanan baharu akan muncul di sini mengikut turutan.</p></div>');
  if (ui.kTab === 'orders') {
    const st = F.posStats(S, t, t);
    return top + (all.length ? `<h4 class="sub">Item terjual hari ini <span class="muted small">(sudah bayar)</span></h4>${itemsTable(st.items)}
      <h4 class="sub">Senarai pesanan</h4><div class="card list">${all.map(orderRow).join('')}</div>` : '<p class="muted center">Belum ada pesanan hari ini.</p>');
  }
  if (!menu.length) return top + `<div class="card center"><p><b>Belum ada menu.</b></p><p class="small muted">Tambah item jualan anda (nama & harga) untuk mula guna Kaunter.</p>
    <button class="btn gold full" data-act="menuNew">+ Tambah item menu</button><button class="btn light full" data-act="kCustom">Jual item lain (harga sendiri)</button></div>`;
  return top + (cats.length > 2 ? `<div class="chips k-cats">${cats.map(c => `<button class="chip ${ui.kCat === c ? 'on' : ''}" data-act="kCat" data-arg="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '')
    + quickTagsRow()
    + `<div class="k-grid">${list.map(m => `<button class="mi ${inCart(m.id) ? 'in' : ''}" data-act="kAdd" data-arg="${m.id}">${inCart(m.id) ? `<i>${inCart(m.id)}</i>` : ''}<b>${esc(m.name)}</b><span>${rm(m.price)}</span></button>`).join('')}
      <button class="mi other" data-act="kCustom"><b>+ Item lain</b><span>harga sendiri</span></button></div>
    <p class="small muted center">Sentuh item untuk tambah ke troli. Sentuh troli di bawah untuk ubah kuantiti.</p>
    <div class="center"><button class="link" data-act="menuNew">+ Tambah item menu</button> · <button class="link" data-act="go" data-arg="tetapan">Urus menu</button></div>`;
}

function quickTagsRow() {
  const tags = S.settings.quickTags || [];
  if (!tags.length) return '';
  const last = ui.cart[ui.lastLine];
  return `<div class="k-tags"><div class="k-last">${last ? `Pilihan untuk: <b>${last.qty}× ${esc(last.name)}</b>${last.tags && last.tags.length ? `<em>${esc(tagTxt(last))}</em>` : ''}` : '<span class="muted">Sentuh item dahulu, kemudian pilihan di bawah</span>'}</div>
    <div class="chips">${tags.map(t => `<button class="chip tag ${last && (last.tags || []).includes(t) ? 'on' : ''}" data-act="kTag" data-arg="${esc(t)}" ${last ? '' : 'disabled'}>${esc(t)}</button>`).join('')}</div></div>`;
}

function renderCartBar() {
  const bar = $('#cartbar'); if (!bar) return;
  const show = ui.view === 'kaunter' && ui.cart.length && !ui.locked;
  bar.classList.toggle('show', !!show);
  if (show) bar.innerHTML = `<button class="cb-info" data-act="kCart"><span>🛒 ${cartQty()} item${ui.cartNote ? ' · 📝' : ''}</span><b>${rm(cartTotal())}</b></button>${S.settings.queueEnabled ? '<button class="btn light cb-later" data-act="kLater">Order<small>bayar nanti</small></button>' : ''}<button class="btn gold" data-act="kPay">Bayar</button>`;
}

function cartSheet() {
  if (!ui.cart.length) { closeSheet(); return; }
  openSheet(`<h3>Troli</h3><div class="list">${ui.cart.map((l, i) => `<div class="li cart-li"><div><b>${esc(l.name)}</b><small>${rm(l.price)} seunit${l.tags && l.tags.length ? ` · <b class="tagtxt">${esc(l.tags.join(', '))}</b>` : ''}</small></div>
      <div class="qty"><button class="btn tiny light" data-act="kQty" data-arg="${i}:-1">−</button><b>${l.qty}</b><button class="btn tiny light" data-act="kQty" data-arg="${i}:1">+</button></div><span class="amt">${rm(l.price * l.qty)}</span></div>`).join('')}</div>
    <div class="rv strong"><span>Jumlah</span><b>${rm(cartTotal())}</b></div>
    <label class="fl">Catatan pesanan <span class="muted">(pilihan)</span><input class="inp" id="cNote" maxlength="60" value="${esc(ui.cartNote)}" placeholder="cth: tak pedas, bungkus, meja 3"></label>
    <div class="row2"><button class="btn danger-o" data-act="kClear">Kosongkan</button><button class="btn primary" data-act="kPay">Bayar ${rm(cartTotal())}</button></div>
    ${S.settings.queueEnabled ? '<button class="btn light full" data-act="kLater">📝 Simpan order — bayar nanti</button>' : ''}`, p => { $('#cNote', p).oninput = e => { ui.cartNote = e.target.value; }; });
}

function customItemSheet() {
  openSheet(`<h3>Item lain</h3><form id="cif" autocomplete="off">
    <label class="fl">Nama item<input class="inp" name="name" maxlength="40" value="Item lain"></label>
    <label class="fl">Harga seunit</label>${moneyInput('price')}
    <label class="fl">Kuantiti<input class="inp" name="qty" type="number" inputmode="numeric" min="1" max="999" value="1"></label>
    <button class="btn primary big-btn full">Tambah ke troli</button></form>`, p => {
    const f = $('#cif', p); setTimeout(() => f.price.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const price = readMoney(f, 'price', { allowZero: true }); const qty = Math.round(Number(f.qty.value));
      if (!(qty >= 1 && qty <= 999)) throw new Error('Kuantiti mesti 1 hingga 999.');
      ui.cart.push({ mid: null, name: f.name.value.trim() || 'Item lain', price, qty, tags: [] }); ui.lastLine = ui.cart.length - 1; closeSheet(); render();
    }); };
  });
}

/** Pay for the cart (new order) or for an existing unpaid order (orderId). finish = also mark Selesai. */
function paySheet(orderId = null, { finish = false } = {}) {
  const ex = orderId ? S.orders.find(o => o.id === orderId) : null;
  if (!ex && !ui.cart.length) return;
  const lines = ex ? ex.items : ui.cart;
  const total = ex ? ex.total : cartTotal();
  const quick = [total, ...[1000, 2000, 5000, 10000].filter(v => v > total)].slice(0, 5);
  openSheet(`<h3>${ex ? `Bayaran pesanan #${ex.no}` : 'Bayaran'}</h3><div class="pay-total">${rm(total)}</div>
    <p class="small muted center">${lines.map(l => `${l.qty} × ${esc(l.name)}`).join(' · ')}</p>
    <div class="seg">${Object.entries(F.PAY_METHODS).map(([k, v]) => `<button type="button" class="${ui.kPay === k ? 'on' : ''}" data-pm="${k}">${v}</button>`).join('')}</div>
    <form id="pyf" autocomplete="off">
      <div id="cashBox" ${ui.kPay === 'tunai' ? '' : 'hidden'}>
        <label class="fl">Wang diterima</label>${moneyInput('paid', total)}
        <div class="chips quick">${quick.map(v => `<button type="button" class="chip" data-q="${v}">${v === total ? 'Tepat' : rm(v)}</button>`).join('')}</div>
        <div class="change" id="chg"></div></div>
      <button class="btn primary big-btn full" id="pyOk">${finish ? 'Sahkan Bayaran & Selesai' : 'Sahkan Bayaran'}</button></form>`, p => {
    const f = $('#pyf', p);
    const upd = () => {
      const paid = F.toSen(f.paid.value), c = $('#chg', p);
      if (isNaN(paid)) c.innerHTML = '<span class="neg">Jumlah tidak sah</span>';
      else if (paid < total) c.innerHTML = `<span class="neg">Kurang ${rm(total - paid)}</span>`;
      else c.innerHTML = `Baki untuk pelanggan: <b>${rm(paid - total)}</b>`;
    };
    f.paid.oninput = upd; upd();
    p.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { f.paid.value = F.senToInput(Number(b.dataset.q)); upd(); });
    p.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { ui.kPay = b.dataset.pm; p.querySelectorAll('[data-pm]').forEach(x => x.classList.toggle('on', x === b)); $('#cashBox', p).hidden = ui.kPay !== 'tunai'; });
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      let paid = null, change = null;
      if (ui.kPay === 'tunai') {
        paid = F.toSen(f.paid.value);
        if (isNaN(paid)) throw new Error('Jumlah wang diterima tidak sah.');
        if (paid < total) throw new Error(`Wang diterima kurang ${rm(total - paid)}.`);
        change = paid - total;
      }
      let o;
      if (ex) {
        o = { ...ex, unpaid: false, pay: ui.kPay, paid, change, paidAt: nowIso(), ...(finish ? { status: 'done', doneAt: nowIso() } : {}) };
      } else {
        const t = T();
        o = { id: uid(), date: t, no: F.nextOrderNo(S, t), time: nowIso(), items: ui.cart.map(cleanLine), total, pay: ui.kPay, paid, change, note: ui.cartNote.trim(), status: S.settings.queueEnabled ? 'queue' : 'done' };
        ui.cart = []; ui.cartNote = ''; ui.lastLine = -1;
      }
      await saveOrder(o);
      closeSheet(); render(); doneSheet(o, { finished: finish });
    }); };
  });
}

/** Save the cart as an order to pay later (goes straight into the Giliran). */
async function saveLater() {
  if (!ui.cart.length) return;
  const t = T();
  const o = { id: uid(), date: t, no: F.nextOrderNo(S, t), time: nowIso(), items: ui.cart.map(cleanLine), total: cartTotal(), pay: null, paid: null, change: null, unpaid: true, note: ui.cartNote.trim(), status: 'queue' };
  await saveOrder(o);
  ui.cart = []; ui.cartNote = ''; ui.lastLine = -1; closeSheet(); render();
  toast(`📝 Order #${o.no} masuk giliran · belum bayar ${rm(o.total)}`, 'ok');
}

async function finishOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  if (!F.isPaid(o)) { paySheet(id, { finish: true }); return; }
  await saveOrder({ ...o, status: 'done', doneAt: nowIso() });
  closeSheet(); render(); toast(`✔ Pesanan #${o.no} selesai`, 'ok');
}

const minsAgo = iso => { const m = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? 'baru' : m < 60 ? `${m} min` : `${Math.floor(m / 60)}j ${m % 60}m`; };
function queueCard(o) {
  const paid = F.isPaid(o), m = Math.floor((Date.now() - Date.parse(o.time)) / 60000);
  return `<div class="qcard ${paid ? '' : 'unpaid'} ${m >= 15 ? 'late' : ''}">
    <div class="q-h"><b class="q-no">#${o.no}</b><span class="q-t">⏱ ${minsAgo(o.time)}</span>${o.date !== T() ? `<span class="pill">${fd(o.date)}</span>` : ''}
      <span class="pill ${paid ? 'ok' : 'warn'}">${paid ? 'Sudah bayar' : 'Belum bayar ' + rm(o.total)}</span></div>
    <ul class="q-items">${o.items.map(l => `<li><b>${l.qty}×</b> ${esc(l.name)}${l.tags && l.tags.length ? `<em class="q-tag">${esc(l.tags.join(', '))}</em>` : ''}</li>`).join('')}</ul>
    ${o.note ? `<div class="q-note">📝 ${esc(o.note)}</div>` : ''}
    <div class="row2"><button class="btn light" data-act="kOrder" data-arg="${o.id}">Butiran</button><button class="btn ${paid ? 'primary' : 'gold'}" data-act="kDone" data-arg="${o.id}">${paid ? '✔ Selesai' : 'Bayar & Selesai'}</button></div></div>`;
}

/** Save an order and update that day's sales in ONE atomic write. */
async function saveOrder(o) {
  const date = o.date, ops = [{ store: 'orders', put: o }];
  const orders = S.orders.filter(x => x.id !== o.id).concat(o);
  const ex = F.dayMap(S).get(date);
  let note = '';
  // A manual total typed earlier today is kept as one order so nothing is lost or counted twice.
  if (ex && ex.status === 'open' && ex.source !== 'pos' && ex.sales > 0 && !F.ordersOn(S, date, { includeVoid: true }).length) {
    const m = { id: uid(), date, no: 0, time: nowIso(), items: [{ mid: null, name: 'Jualan manual (sebelum Kaunter)', price: ex.sales, qty: 1 }], total: ex.sales, pay: 'lain', manual: true, status: 'done' };
    ops.push({ store: 'orders', put: m }); orders.push(m); note = ` Jualan manual ${rm(ex.sales)} dikekalkan sebagai pesanan #0.`;
  }
  if (ex && ex.status === 'closed') note = ' Hari ini ditukar daripada Cuti kepada Berniaga.';
  const day = { date, status: 'open', sales: F.posDayTotal({ orders }, date), source: 'pos', updatedAt: nowIso() };
  ops.push({ store: 'days', put: day });
  await DB.write(ops);
  S.orders = orders; S.days = S.days.filter(d => d.date !== date).concat(day);
  const w = weekWarning(date);
  if (note || w) toast(note + (w ? ' ' + w : ''), 'warn');
}

function receiptText(o) {
  const s = S.settings;
  const lines = o.items.map(l => `${l.qty} x ${l.name}${tagTxt(l)}  ${rm(l.price * l.qty)}`).join('\n');
  return `*${s.businessName.toUpperCase()}*\nResit #${o.no} · ${fd(o.date)} ${hhmm(o.time)}\n\n${lines}\n\n*JUMLAH: ${rm(o.total)}*\n${F.isPaid(o) ? `Bayaran: ${F.PAY_METHODS[o.pay]}${o.pay === 'tunai' && o.paid !== null ? ` ${rm(o.paid)} · Baki ${rm(o.change)}` : ''}` : 'BELUM DIBAYAR'}${o.note ? '\nCatatan: ' + o.note : ''}${o.void ? '\n(PESANAN INI DIBATALKAN)' : ''}\n\nTerima kasih! 🍗`;
}
async function shareReceipt(o) {
  const text = receiptText(o);
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

function doneSheet(o, { finished = false } = {}) {
  const q = o.status === 'queue';
  openSheet(`<div class="done-box"><div class="done-ic">✅</div><h3>Pesanan #${o.no} ${finished ? 'dibayar & selesai' : q ? 'masuk giliran' : 'disimpan'}</h3><div class="pay-total">${rm(o.total)}</div>
    ${o.pay === 'tunai' ? `<div class="change big">Baki: <b>${rm(o.change)}</b></div>` : `<p class="muted">${F.PAY_METHODS[o.pay]}</p>`}
    <p class="small muted">Jualan hari ini: <b>${rm(F.posDayTotal(S, T()))}</b>${S.settings.queueEnabled ? ` · Giliran: <b>${F.queueOrders(S).length}</b>` : ''}</p></div>
    <div class="row2"><button class="btn light" id="dsShare">📤 Kongsi resit</button><button class="btn primary" data-act="closeSheet">${finished ? 'OK' : 'Pesanan baharu'}</button></div>`, p => {
    $('#dsShare', p).onclick = () => shareReceipt(o);
  });
}

function orderRow(o) {
  const items = o.items.map(l => `${l.qty}× ${esc(l.name)}${esc(tagTxt(l))}`).join(', ');
  const st = o.void ? ' · DIBATALKAN' : (F.inQueue(o) ? ' · 🟠 Menunggu' : '') + (F.isPaid(o) ? '' : ' · Belum bayar');
  return `<div class="li ${o.void ? 'void' : ''}" data-act="kOrder" data-arg="${o.id}"><div><b>#${o.no} · ${hhmm(o.time)}${st}</b><small>${items} · ${F.isPaid(o) ? (F.PAY_METHODS[o.pay] || o.pay) : 'bayar nanti'}${o.note ? ' · 📝 ' + esc(o.note) : ''}</small></div><span class="amt ${o.void ? 'muted' : F.isPaid(o) ? 'g' : 'b'}">${rm(o.total)}</span></div>`;
}

function orderSheet(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  openSheet(`<h3>Pesanan #${o.no}</h3><p class="muted">${fdl(o.date)} · ${hhmm(o.time)} · ${F.isPaid(o) ? (F.PAY_METHODS[o.pay] || o.pay) : '<b class="neg">Belum bayar</b>'}${F.inQueue(o) ? ' · 🟠 Menunggu ' + minsAgo(o.time) : ''}</p>
    ${o.note ? `<div class="note-box small">📝 ${esc(o.note)}</div>` : ''}
    ${o.void ? `<div class="alert red small">${ICON.warn}<div>Dibatalkan${o.voidReason ? ': ' + esc(o.voidReason) : ''}. Tidak dikira dalam jualan.</div></div>` : ''}
    <div class="card rv-card">${o.items.map(l => `<div class="rv"><span>${l.qty} × ${esc(l.name)}${l.tags && l.tags.length ? ` <b class="tagtxt">${esc(tagTxt(l))}</b>` : ''}</span><b>${rm(l.price * l.qty)}</b></div>`).join('')}
      <div class="rv strong"><span>Jumlah</span><b>${rm(o.total)}</b></div>
      ${o.pay === 'tunai' && o.paid !== null && o.paid !== undefined ? `<div class="rv"><span>Diterima / Baki</span><b>${rm(o.paid)} / ${rm(o.change)}</b></div>` : ''}</div>
    ${!o.void && !F.isPaid(o) ? `<button class="btn gold big-btn full" data-act="kPayOrder" data-arg="${o.id}">Terima bayaran ${rm(o.total)}</button>` : ''}
    ${!o.void && F.inQueue(o) ? `<button class="btn primary full" data-act="kDone" data-arg="${o.id}">${F.isPaid(o) ? '✔ Tandakan selesai' : 'Bayar & Selesai'}</button>` : ''}
    ${!o.void && !F.inQueue(o) && S.settings.queueEnabled && o.date === T() && !o.manual ? `<button class="btn light full" data-act="kRequeue" data-arg="${o.id}">↩ Kembalikan ke giliran</button>` : ''}
    <button class="btn light full" id="osShare">📤 Kongsi resit</button>
    ${o.void ? '' : '<button class="btn danger-o full" id="osVoid">Batalkan pesanan</button>'}`, p => {
    $('#osShare', p).onclick = () => shareReceipt(o);
    const v = $('#osVoid', p);
    if (v) v.onclick = () => guarded(async () => {
      const reason = await ask({ title: `Batalkan pesanan #${o.no}?`, msg: `${rm(o.total)} akan ditolak daripada jualan ${fd(o.date)}. Rekod pesanan kekal untuk semakan.`, ok: 'Batalkan pesanan', danger: true, input: 'Sebab (cth: salah tekan, pelanggan batal)' });
      if (!reason) return;
      await saveOrder({ ...o, void: true, voidReason: reason, voidAt: nowIso() });
      closeSheet(); render(); toast(`Pesanan #${o.no} dibatalkan`, 'warn');
    });
  });
}

function menuItemSheet(id) {
  const s = S.settings, m = id ? s.menu.find(x => x.id === id) : { name: '', price: null, cat: '' };
  const cats = [...new Set((s.menu || []).map(x => x.cat).filter(Boolean))];
  openSheet(`<h3>${id ? 'Edit item' : 'Tambah item menu'}</h3><form id="mif" autocomplete="off">
    <label class="fl">Nama item<input class="inp" name="name" maxlength="40" required value="${esc(m.name)}" placeholder="cth: Ayam Gunting Besar"></label>
    <label class="fl">Harga</label>${moneyInput('price', m.price)}
    <label class="fl">Kategori <span class="muted">(pilihan)</span><input class="inp" name="cat" maxlength="20" list="catlist" value="${esc(m.cat || '')}" placeholder="cth: Ayam, Minuman, Set"></label>
    <datalist id="catlist">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    ${id ? `<label class="toggle"><input type="checkbox" name="hidden" ${m.hidden ? 'checked' : ''}><span>Sembunyikan dari Kaunter (cth: habis stok)</span></label>` : ''}
    <button class="btn primary big-btn full">${id ? 'Simpan' : 'Tambah'}</button>
    ${id ? '<button type="button" class="btn danger-o full" id="miDel">Padam item</button>' : ''}</form>`, p => {
    const f = $('#mif', p); if (!id) setTimeout(() => f.name.focus(), 250);
    f.onsubmit = e => { e.preventDefault(); guarded(async () => {
      const name = f.name.value.trim(); if (!name) throw new Error('Nama item wajib diisi.');
      const price = readMoney(f, 'price', { allowZero: true });
      if (s.menu.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) throw new Error('Nama item sudah ada dalam menu.');
      const item = { ...(id ? m : { id: uid() }), name, price, cat: f.cat.value.trim(), hidden: id ? f.hidden.checked : false };
      s.menu = id ? s.menu.map(x => x.id === id ? item : x) : [...s.menu, item];
      await saveSettings(); closeSheet(); render(); toast(id ? '✅ Item dikemas kini' : `✅ ${name} ditambah`, 'ok');
    }); };
    const d = $('#miDel', p);
    if (d) d.onclick = () => guarded(async () => {
      if (!await ask({ title: `Padam ${m.name}?`, msg: 'Pesanan lama yang mengandungi item ini tidak terjejas.', ok: 'Padam', danger: true })) return;
      s.menu = s.menu.filter(x => x.id !== id); await saveSettings(); closeSheet(); render();
    });
  });
}

/** Table of items sold (best first). */
function itemsTable(items, limit = 50) {
  if (!items.length) return '<p class="small muted">Tiada item terjual.</p>';
  return `<div class="card table"><div class="tr th"><span>Item</span><span>Kuantiti</span><span>Jualan</span></div>
    ${items.slice(0, limit).map(i => `<div class="tr"><span>${esc(i.name)}</span><span>${i.qty}</span><span>${rm(i.total)}</span></div>`).join('')}</div>`;
}

function posReportBlock(from, to) {
  const month = F.posStats(S, from, to);
  if (!month.orders && !month.voided) return '';
  // days in this month that have Kaunter orders, newest first
  const days = [...new Set((S.orders || []).filter(o => o.date >= from && o.date <= to && !o.void && F.isPaid(o)).map(o => o.date))].sort().reverse();
  if (ui.posDay && !days.includes(ui.posDay)) ui.posDay = null;
  const d = ui.posDay;
  const st = d ? F.posStats(S, d, d) : month;
  const label = d ? fdl(d) : 'sepanjang ' + F.fmtMonth(F.monthKey(from));
  return `<h2 class="sec">Kaunter</h2>
  <div class="chips day-chips"><button class="chip ${d ? '' : 'on'}" data-act="posDay" data-arg="">Sebulan</button>${days.map(x => `<button class="chip ${x === d ? 'on' : ''}" data-act="posDay" data-arg="${x}">${Number(x.slice(8))} ${F.MONTH_SHORT[Number(x.slice(5, 7)) - 1]} <small>${F.DAY_SHORT[F.dow(x)]}</small></button>`).join('')}</div>
  <p class="small muted">Menunjukkan: <b>${label}</b></p>
  <div class="kpis">${kpi('Bilangan pesanan', String(st.orders), st.voided ? `${st.voided} dibatalkan` : '')}${kpi('Jualan kaunter', rm(st.total), 'Purata ' + rm(st.avgOrder) + ' / pesanan')}
    ${Object.entries(F.PAY_METHODS).filter(([k]) => k !== 'lain' || st.pay.lain).map(([k, v]) => kpi(v, rm(st.pay[k] || 0), st.total ? Math.round((st.pay[k] || 0) / st.total * 100) + '% daripada kaunter' : '')).join('')}</div>
  <h2 class="sec">Item terlaris ${d ? '— ' + F.fmtDate(d, 'long') : '(sebulan)'}</h2>
  ${itemsTable(st.items, d ? 50 : 20)}`;
}

/* ================================================================== */
/* First-time setup & demo data                                        */
/* ================================================================== */
function renderSetup() {
  $('#app').classList.add('hidden');
  const root = $('#setup'); root.classList.add('open');
  root.innerHTML = `<div class="setup-in">
    <div class="logo-badge xl">AGL</div><h1>AYAM GUNTING LEDANG</h1><p class="muted">Aplikasi Kewangan Pintar · Persediaan kali pertama</p>
    <form id="setupF" class="card" autocomplete="off">
      <label class="fl">Modal perniagaan permulaan <span class="muted">(wang tunai untuk berniaga)</span></label>${moneyInput('cap', 0)}
      <label class="fl">Baki Tabung AGL sedia ada</label>${moneyInput('agl', 0)}
      <p class="small muted">Kedua-dua jumlah di atas dimasukkan ke Tabung AGL. Jangan isi jumlah yang sama dua kali.</p>
      <label class="fl">${dot('SUBUH')} Baki Tabung Subuh sedia ada</label>${moneyInput('subuh', 0)}
      <label class="fl">${dot('SALAM')} Baki Tabung Salam sedia ada</label>${moneyInput('salam', 0)}
      <label class="fl">Modal minimum diperlukan untuk minggu depan</label>${moneyInput('min', 0)}
      <label class="fl">Sasaran Tabung Salam <span class="muted">(pilihan)</span></label>${moneyInput('target', 0)}
      <label class="fl">Tarikh mula guna<input class="inp" type="date" name="date" value="${T()}" max="${T()}"></label>
      <button class="btn primary big-btn full">Mula Guna Aplikasi</button>
    </form>
    <button class="btn ghost full" id="demoBtn">🧪 Cuba dahulu dengan data demo</button>
    <p class="small muted center">Semua data disimpan dalam telefon ini sahaja.</p></div>`;
  const f = $('#setupF');
  f.onsubmit = e => { e.preventDefault(); guarded(async () => {
    const v = k => readMoney(f, k, { allowZero: true });
    const date = f.date.value && f.date.value <= T() ? f.date.value : T();
    const vals = { cap: v('cap'), agl: v('agl'), subuh: v('subuh'), salam: v('salam'), min: v('min'), target: v('target') };
    const ops = [];
    const mk = (fund, amount, extra = {}) => ops.push({ store: 'txns', put: { id: uid(), type: 'opening', fund, date, amount, createdAt: nowIso(), ...extra } });
    if (vals.cap) mk('AGL', vals.cap, { initial: true, note: 'Modal perniagaan permulaan' });
    mk('AGL', vals.agl); mk('SUBUH', vals.subuh); mk('SALAM', vals.salam);
    const settings = { ...S.settings, minCapital: vals.min, setupDone: true, setupDate: date, demo: false };
    settings.funds = settings.funds.map(f => f.id === 'SALAM' ? { ...f, target: vals.target } : f);
    ops.push({ store: 'kv', put: { key: 'settings', value: settings } });
    await DB.write(ops); await loadState();
    root.classList.remove('open'); root.innerHTML = ''; render(); toast('Selamat datang! Mula rekod jualan hari ini.', 'ok');
  }); };
  $('#demoBtn').onclick = () => guarded(async () => { await loadDemo(); root.classList.remove('open'); root.innerHTML = ''; render(); });
}

async function loadDemo() {
  const t = T();
  const start = F.addDays(F.weekIdOf(S, t), -42); // 6 weeks back
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const days = [], txns = [];
  const op = (fund, amt, extra = {}) => txns.push({ id: uid(), type: 'opening', fund, date: start, amount: amt, createdAt: nowIso(), demo: true, ...extra });
  op('AGL', 150000, { initial: true, note: 'Modal perniagaan permulaan' }); op('AGL', 50000); op('SUBUH', 20000); op('SALAM', 300000);
  for (let d = start; d < t; d = F.addDays(d, 1)) {
    const w = F.dow(d);
    if (w === 1 || w === 3 || w === 4 || (w === 6 && rnd() < 0.3)) days.push({ date: d, status: 'open', sales: Math.round((450 + rnd() * 400)) * 100 });
    else if (rnd() < 0.85) days.push({ date: d, status: 'closed', sales: 0 });
    if (w === 1) {
      const g = uid();
      txns.push({ id: uid(), type: 'expense', fund: 'AGL', date: d, amount: Math.round(380 + rnd() * 80) * 100, category: 'Ayam', item: 'Ayam', qty: 40, unit: 'kg', groupId: g, createdAt: nowIso(), note: 'Pasar borong' });
      txns.push({ id: uid(), type: 'expense', fund: 'AGL', date: d, amount: Math.round(90 + rnd() * 40) * 100, category: 'Tepung', createdAt: nowIso() });
      txns.push({ id: uid(), type: 'expense', fund: 'AGL', date: d, amount: 6500, category: 'Minyak masak', createdAt: nowIso() });
      txns.push({ id: uid(), type: 'expense', fund: 'AGL', date: d, amount: 4000, category: 'Packaging', createdAt: nowIso() });
    }
    if (w === 3 && rnd() < 0.5) txns.push({ id: uid(), type: 'expense', fund: 'AGL', date: d, amount: 3200, category: 'Gas', createdAt: nowIso() });
    if (w === 4 && rnd() < 0.35) txns.push({ id: uid(), type: 'other_income', fund: null, date: d, amount: 2500 + Math.round(rnd() * 20) * 100, category: 'Minyak terpakai', createdAt: nowIso() });
  }
  txns.push({ id: uid(), type: 'withdraw', fund: 'SUBUH', date: F.addDays(start, 16), amount: 25000, reason: 'Barang dapur', createdAt: nowIso() });
  const settings = { ...F.defaultSettings(), minCapital: 150000, setupDone: true, setupDate: start, demo: true };
  settings.funds = settings.funds.map(f => f.id === 'SALAM' ? { ...f, target: 1000000 } : f);
  const tmp = { settings, days, txns, allocations: [], stock: [] };
  // confirm all finished weeks except the most recent one (so a pending allocation is visible)
  const weeks = F.unconfirmedWeeks(tmp, t).filter(w => F.addDays(w, 6) < t);
  for (const w of weeks.slice(0, -1)) tmp.allocations.push(F.confirmAllocation(tmp, w, t, nowIso()));
  // Kaunter demo: sample menu + orders for the latest business days (prices are examples only)
  settings.menu = [['Ayam Gunting Kecil', 500, 'Ayam'], ['Ayam Gunting Besar', 800, 'Ayam'], ['Set Ayam + Nasi', 1000, 'Set'], ['Air Sirap', 200, 'Minuman'], ['Teh O Ais', 250, 'Minuman'], ['Sos Tambahan', 50, 'Tambahan']]
    .map(([name, price, cat]) => ({ id: uid(), name, price, cat }));
  const orders = [];
  for (const d of days.filter(x => x.status === 'open').slice(-2)) {
    let no = 0, tot = 0;
    while (tot < d.sales - 2000) {
      const items = [];
      for (const m of settings.menu) if (rnd() < 0.35) items.push({ mid: m.id, name: m.name, price: m.price, qty: 1 + Math.floor(rnd() * 3) });
      if (!items.length) continue;
      const total = F.cartTotal(items); tot += total; no++;
      orders.push({ id: uid(), date: d.date, no, time: `${d.date}T${String(3 + Math.floor(no / 6)).padStart(2, '0')}:${String((no * 7) % 60).padStart(2, '0')}:00.000Z`, items, total, pay: rnd() < 0.6 ? 'tunai' : 'qr' });
    }
    d.sales = tot; d.source = 'pos';
  }
  // Giliran demo: three orders waiting today (one paid, two "bayar nanti")
  const now = Date.now(), m0 = settings.menu;
  const qo = [[9, [[m0[1], 2, ['Extra pedas']], [m0[3], 1]], false, ''], [5, [[m0[0], 2, ['Tak pedas']], [m0[0], 1, ['Tak gunting']], [m0[5], 2]], true, ''], [1, [[m0[2], 1, ['Pedas']], [m0[4], 1]], true, 'bungkus']]
    .map(([ago, its, unpaid, note], i) => { const items = its.map(([m, q, tags]) => ({ mid: m.id, name: m.name, price: m.price, qty: q, ...(tags ? { tags } : {}) }));
      return { id: uid(), date: t, no: i + 1, time: new Date(now - ago * 60000).toISOString(), items, total: F.cartTotal(items), pay: unpaid ? null : 'tunai', paid: unpaid ? null : F.cartTotal(items), change: unpaid ? null : 0, unpaid, note, status: 'queue' }; });
  orders.push(...qo);
  const di = days.findIndex(d => d.date === t);
  const td = { date: t, status: 'open', sales: qo.filter(o => !o.unpaid).reduce((a, o) => a + o.total, 0), source: 'pos' };
  if (di >= 0) days[di] = td; else days.push(td);
  const tmp2 = { ...tmp, days }; tmp2.allocations = [];
  for (const w of weeks.slice(0, -1)) tmp2.allocations.push(F.confirmAllocation(tmp2, w, t, nowIso()));
  await DB.replaceAll({ days, txns, allocations: tmp2.allocations, stock: [], orders, kv: [{ key: 'settings', value: settings }] });
  await loadState(); toast('Data demo dimuatkan', 'ok');
}

/* ================================================================== */
/* Global actions                                                      */
/* ================================================================== */
const ACTIONS = {
  closeSheet, go: v => { ui.view = v; closeSheet(); render(); scrollTo(0, 0); },
  salesSheet: d => salesSheet(d || T()), expSheet: () => expSheet({ tab: 'kos' }), expSheetDate: d => expSheet({ date: d, tab: 'kos' }), expSheetTab: tab => expSheet({ tab }),
  expTab: tab => { ui.expTab = tab; expSheet({ tab }); },
  wSheet: f => wSheet(f || null), wFund: f => wSheet(f),
  cuti: d => guarded(async () => { if (await markCuti(d)) render(); }),
  daySheet, fund: f => { ui.fund = f; if (ui.view !== 'tabung') ui.view = 'tabung'; render(); },
  editTxn: id => { const t = S.txns.find(x => x.id === id); if (!t) return; closeSheet(); if (t.type === 'opening') editOpening(t); else if (t.type === 'other_income') incomeSheet({ edit: t }); else if (t.type === 'expense' || t.type === 'capital_in') expSheet({ edit: t }); else guarded(async () => { if (await deleteTxnFlow(t)) render(); }); },
  calMove: n => { ui.calMonth = F.addMonths(ui.calMonth, Number(n)); render(); },
  repMove: n => { ui.repMonth = F.addMonths(ui.repMonth, Number(n)); ui.posDay = null; render(); },
  posDay: d => { ui.posDay = d || null; render(); },
  yearMove: n => { ui.repYear = String(Number(ui.repYear) + Number(n)); render(); },
  repMode: m => { ui.repMode = m; render(); },
  allocReview, allocUndo: w => guarded(() => allocUndo(w)),
  csv: k => exportCSV(k), print: () => printMonth(ui.repMonth),
  backup: () => guarded(makeBackup), restore: () => pickFile('application/json,.json', restoreBackup),
  bulkCuti: () => guarded(async () => {
    const t = T(), ym = ui.calMonth, last = F.monthEnd(ym) < t ? F.monthEnd(ym) : t, dm = F.dayMap(S);
    const from = F.monthStart(ym) > S.settings.setupDate ? F.monthStart(ym) : S.settings.setupDate;
    const list = from > last ? [] : F.dateRange(from, last).filter(d => !dm.get(d) && !S.settings.operatingDows.includes(F.dow(d)));
    if (!await ask({ title: 'Tandakan Cuti?', msg: `${list.length} hari (bukan hari biasa berniaga) yang belum direkod akan ditandakan Cuti. Hari biasa berniaga tidak disentuh.`, ok: 'Tandakan' })) return;
    await DB.write(list.map(d => ({ store: 'days', put: { date: d, status: 'closed', sales: 0, updatedAt: nowIso() } })));
    await loadState(); render(); toast(`${list.length} hari ditandakan Cuti`, 'ok');
  }),
  logo: () => pickFile('image/*', async file => {
    const img = new Image(); img.src = URL.createObjectURL(file); await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    const sz = Math.min(img.width, img.height); x.drawImage(img, (img.width - sz) / 2, (img.height - sz) / 2, sz, sz, 0, 0, 160, 160);
    S.settings.logo = c.toDataURL('image/png'); await saveSettings(); render(); toast('Logo dikemas kini', 'ok');
  }),
  logoDel: () => guarded(async () => { S.settings.logo = null; await saveSettings(); render(); }),
  fxToggle: id => guarded(async () => { const f = S.settings.fixedExpenses.find(x => x.id === id); f.active = !f.active; if (f.active) { const ns = fxStart(f.day); if (ns > f.startMonth) f.startMonth = ns; } await saveSettings(); await applyFixedExpenses(); render(); }),
  fxDel: id => guarded(async () => { if (!await ask({ title: 'Buang belanja tetap?', msg: 'Rekod belanja yang sudah dibuat tidak dipadam.', ok: 'Buang', danger: true })) return; S.settings.fixedExpenses = S.settings.fixedExpenses.filter(x => x.id !== id); await saveSettings(); render(); }),
  kAdd: id => {
    const m = S.settings.menu.find(x => x.id === id); if (!m) return;
    // same item without options → add quantity; otherwise a new line (so "1 pedas + 1 tak pedas" stay separate)
    const i = ui.cart.findIndex(x => x.mid === id && !(x.tags && x.tags.length));
    if (i >= 0) { ui.cart[i].qty++; ui.lastLine = i; } else { ui.cart.push({ mid: id, name: m.name, price: m.price, qty: 1, tags: [] }); ui.lastLine = ui.cart.length - 1; }
    render();
  },
  kTag: tag => {
    const l = ui.cart[ui.lastLine]; if (!l) { toast('Sentuh item dahulu, kemudian pilihan.'); return; }
    l.tags = l.tags || [];
    if (l.tags.includes(tag)) l.tags = l.tags.filter(t => t !== tag);
    else { if (/pedas/i.test(tag)) l.tags = l.tags.filter(t => !/pedas/i.test(t)); l.tags.push(tag); } // only one spice level
    render();
  },
  kQty: arg => { const [i, d] = arg.split(':'); const l = ui.cart[Number(i)]; if (!l) return; l.qty += Number(d); if (l.qty <= 0) { ui.cart.splice(Number(i), 1); ui.lastLine = ui.cart.length - 1; } cartSheet(); render(); },
  tagDel: t => guarded(async () => { S.settings.quickTags = (S.settings.quickTags || []).filter(x => x !== t); await saveSettings(); render(); }),
  kCart: () => cartSheet(), kClear: () => { ui.cart = []; ui.lastLine = -1; closeSheet(); render(); }, kPay: () => paySheet(),
  kLater: () => guarded(saveLater), kDone: id => guarded(() => finishOrder(id)), kPayOrder: id => paySheet(id),
  kRequeue: id => guarded(async () => { const o = S.orders.find(x => x.id === id); await saveOrder({ ...o, status: 'queue' }); closeSheet(); ui.kTab = 'queue'; render(); }),
  kCustom: () => customItemSheet(), kTab: tb => { ui.kTab = tb; render(); }, kCat: c => { ui.kCat = c; render(); },
  incomeSheet: d => incomeSheet({ date: d || T() }),
  plSheet: d => purchaseListSheet(d || T()),
  kOrder: id => orderSheet(id), menuNew: () => menuItemSheet(null), menuEdit: id => menuItemSheet(id),
  fundNew: () => fundSheet(null), fundEdit: id => fundSheet(id), deposit: id => depositSheet(id),
  pinSet: setPinFlow,
  pinDel: () => guarded(async () => { if (!await ask({ title: 'Buang PIN?', ok: 'Buang', danger: true })) return; S.settings.pinHash = S.settings.pinSalt = null; await saveSettings(); render(); toast('PIN dibuang'); }),
  clearDemo: () => guarded(async () => {
    if (!await ask({ title: 'Kosongkan data demo?', msg: 'Semua data demo akan dipadam. Anda akan dibawa ke persediaan untuk memasukkan baki sebenar.', ok: 'Kosongkan', danger: true })) return;
    await DB.replaceAll({ kv: [] }); await loadState(); ui.view = 'utama'; render();
  }),
  wipe: () => guarded(async () => {
    if (!await ask({ title: 'Padam SEMUA data?', msg: 'Semua jualan, belanja, tabung dan tetapan akan dipadam kekal daripada telefon ini. Buat sandaran dahulu!', ok: 'Padam semua', danger: true, typeWord: 'PADAM' })) return;
    await DB.replaceAll({ kv: [] }); await loadState(); ui.view = 'utama'; render(); toast('Semua data dipadam');
  }),
  reload: () => { navigator.serviceWorker?.getRegistration().then(r => { if (r && r.waiting) r.waiting.postMessage('SKIP_WAITING'); else location.reload(); }); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el.dataset.arg);
});

function applyTheme() {
  const th = S.settings.theme;
  const dark = th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').setAttribute('content', dark ? '#1a0b0b' : '#8B1A1A');
}

/* ================================================================== */
/* Service worker & boot                                               */
/* ================================================================== */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const notify = () => { const b = $('#update'); b.classList.add('show'); };
    if (reg.waiting && navigator.serviceWorker.controller) notify();
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) notify(); });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(err => console.warn('SW gagal', err));
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!refreshing) { refreshing = true; location.reload(); } });
}

async function boot() {
  initChartTips();
  document.querySelectorAll('#nav button').forEach(b => b.onclick = () => ACTIONS.go(b.dataset.view));
  try { await loadState(); }
  catch (e) { document.body.innerHTML = `<div class="fatal"><h2>Tidak dapat membuka pangkalan data</h2><p>${esc(e.message)}</p><p>Pastikan anda tidak menggunakan mod Inkognito.</p></div>`; return; }
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  ui.persisted = await DB.requestPersistence();
  registerSW();
  if (S.settings.setupDone) await applyFixedExpenses();
  render();
  if (S.settings.pinHash) showLock();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ui.hiddenAt = Date.now();
    else {
      if (S.settings.pinHash && !ui.locked && Date.now() - ui.hiddenAt > 60000) showLock();
      if (S.settings.setupDone && !ui.locked) applyFixedExpenses().then(() => { if (!$('#sheet').classList.contains('open')) render(); }); // date may have changed overnight
    }
  });
  setInterval(() => { if (ui.view === 'kaunter' && ui.kTab === 'queue' && !ui.locked && !$('#sheet').classList.contains('open') && !$('#dialog').classList.contains('open')) render(); }, 30000);
  window.__agl = { S, F, version: APP_VERSION }; // for debugging/testing only (local)
}
boot();
