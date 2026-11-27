/*
 * AGL Smart Finance — finance engine
 * Pure, deterministic functions. No DOM, no storage, no network.
 * All money is stored and calculated as INTEGER SEN (RM 1.00 = 100 sen)
 * so there are no floating-point rounding errors.
 */

export const TZ = 'Asia/Kuala_Lumpur';
export const FUNDS = ['SUBUH', 'SALAM', 'AGL'];
export const FUND_NAMES = { SUBUH: 'Tabung Subuh', SALAM: 'Tabung Salam', AGL: 'Tabung AGL' };

export const CATEGORIES = [
  'Ayam', 'Tepung', 'Minyak masak', 'Serbuk perasa', 'Sos', 'Packaging',
  'Gas', 'Pengangkutan', 'Peralatan', 'Sewa tapak', 'Penyelenggaraan', 'Lain-lain'
];
// Categories treated as stock (bahan mentah) for the optional inventory feature.
// Uncategorised purchases are treated as stock, because weekly purchases are mostly stock.
export const STOCK_CATEGORIES = ['Ayam', 'Tepung', 'Minyak masak', 'Serbuk perasa', 'Sos', 'Packaging', ''];
export const EQUIPMENT_CATEGORIES = ['Peralatan'];

export const DAY_NAMES = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export const DAY_SHORT = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
export const MONTH_NAMES = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

export const MAX_SEN = 99999999; // RM 999,999.99 per entry

export function defaultSettings() {
  return {
    businessName: 'Ayam Gunting Ledang',
    shortName: 'AGL',
    logo: null,
    pct: { SUBUH: 50, SALAM: 30, AGL: 20 },
    minCapital: 0,
    salamTarget: 0,
    weekStartDow: 1,            // 1 = Isnin
    operatingDows: [1, 3, 4],   // Isnin, Rabu, Khamis (panduan sahaja)
    fixedExpenses: [],
    dateFormat: 'dmy',          // 'dmy' = 27/11/2026, 'long' = 27 Nov 2026
    theme: 'auto',
    pinHash: null, pinSalt: null,
    salamWithdrawEnabled: false,
    inventoryEnabled: false,
    openingStock: 0,
    setupDone: false,
    setupDate: null,
    demo: false,
    lastBackup: null
  };
}

/* ------------------------------------------------------------------ */
/* Dates (always 'YYYY-MM-DD' strings in Malaysia time)                */
/* ------------------------------------------------------------------ */

export function todayKL(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function parseD(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
export function fmtISO(dt) { return dt.toISOString().slice(0, 10); }
export function addDays(s, n) { const d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return fmtISO(d); }
export function dow(s) { return parseD(s).getUTCDay(); }
export function weekStart(s, startDow = 1) { return addDays(s, -((dow(s) - startDow + 7) % 7)); }
export function weekEnd(s, startDow = 1) { return addDays(weekStart(s, startDow), 6); }
export function monthKey(s) { return s.slice(0, 7); }
export function monthStart(ym) { return ym + '-01'; }
export function daysInMonth(ym) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export function monthEnd(ym) { return ym + '-' + String(daysInMonth(ym)).padStart(2, '0'); }
export function addMonths(ym, n) {
  let [y, m] = ym.split('-').map(Number); m += n;
  while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
  return y + '-' + String(m).padStart(2, '0');
}
export function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return fmtISO(parseD(s)) === s;
}
export function dateRange(from, to) { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; }
export function fmtDate(s, style = 'dmy') {
  if (!s) return '-';
  const [y, m, d] = s.split('-');
  if (style === 'long') return `${Number(d)} ${MONTH_SHORT[Number(m) - 1]} ${y}`;
  return `${d}/${m}/${y}`;
}
export function fmtMonth(ym) { const [y, m] = ym.split('-'); return `${MONTH_NAMES[Number(m) - 1]} ${y}`; }

/* ------------------------------------------------------------------ */
/* Money                                                              */
/* ------------------------------------------------------------------ */

/** Parse user input into integer sen. Returns NaN if invalid. */
export function toSen(input) {
  if (typeof input === 'number') {
    if (!isFinite(input) || input < 0) return NaN;
    return Math.round(input * 100);
  }
  if (typeof input !== 'string') return NaN;
  let s = input.replace(/rm/ig, '').replace(/\s/g, '');
  if (s === '') return NaN;
  if (!s.includes('.') && /^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); // decimal comma keyboards
  else s = s.replace(/,/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(s) && !/^\.\d{1,2}$/.test(s)) return NaN;
  const [whole, frac = ''] = s.split('.');
  const sen = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2));
  return sen > MAX_SEN ? NaN : sen;
}

export function fmtRM(sen, { sign = false } = {}) {
  if (sen === null || sen === undefined || isNaN(sen)) return 'RM 0.00';
  const neg = sen < 0; const abs = Math.abs(Math.round(sen));
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const str = `RM ${whole}.${String(abs % 100).padStart(2, '0')}`;
  if (neg) return '-' + str;
  return sign && sen > 0 ? '+' + str : str;
}
export function senToInput(sen) { return (sen / 100).toFixed(2); }

/* ------------------------------------------------------------------ */
/* Allocation percentages                                              */
/* ------------------------------------------------------------------ */

export function validatePct(pct) {
  const vals = FUNDS.map(f => Number(pct?.[f]));
  if (vals.some(v => !isFinite(v) || v < 0 || v > 100)) return { ok: false, msg: 'Setiap peratus mesti antara 0 dan 100.' };
  const total = Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100;
  if (total !== 100) return { ok: false, msg: `Jumlah peratus mesti 100%. Sekarang: ${total}%.`, total };
  return { ok: true, total };
}

/** Split integer sen by percentages using the largest-remainder method (always sums exactly). */
export function splitByPct(amount, pct) {
  const out = {}; let used = 0; const rems = [];
  FUNDS.forEach((f, i) => {
    const exact = amount * Number(pct[f]) / 100;
    out[f] = Math.floor(exact + 1e-9); used += out[f];
    rems.push({ f, r: exact - out[f], i });
  });
  let left = amount - used;
  rems.sort((a, b) => (b.r - a.r) || (a.i - b.i));
  for (let k = 0; left > 0; k = (k + 1) % rems.length, left--) out[rems[k].f]++;
  return out;
}

/* ------------------------------------------------------------------ */
/* Ledger helpers                                                      */
/* ------------------------------------------------------------------ */

const sum = (arr, fn) => arr.reduce((a, x) => a + (fn ? fn(x) : x), 0);

export function dayMap(state) { const m = new Map(); for (const d of state.days) m.set(d.date, d); return m; }
export function daySales(day) { return day && day.status === 'open' ? (day.sales || 0) : 0; }

export function salesInRange(state, from, to) { return sum(state.days.filter(d => d.date >= from && d.date <= to), daySales); }
export function expensesInRange(state, from, to) {
  return state.txns.filter(t => t.type === 'expense' && t.date >= from && t.date <= to);
}
export function expenseTotal(state, from, to) { return sum(expensesInRange(state, from, to), t => t.amount); }

/** Amount transferred INTO each fund by a confirmed allocation. */
export function allocInflow(a) {
  return { AGL: a.recovery + a.topup + a.toAGL, SUBUH: a.toSubuh, SALAM: a.toSalam };
}

/**
 * Actual fund balances from the ledger.
 * opts.upto: include transactions dated <= upto, and allocations whose week ended <= upto.
 * opts.excludeAllocFrom: ignore allocations for this week and later (used for allocation maths).
 */
export function fundBalances(state, opts = {}) {
  const { upto = null, excludeAllocFrom = null } = opts;
  const b = { AGL: 0, SUBUH: 0, SALAM: 0 };
  for (const t of state.txns) {
    // Opening balances existed before any record, so they always count (even for back-dated weeks).
    if (upto && t.date > upto && t.type !== 'opening') continue;
    switch (t.type) {
      case 'opening': case 'capital_in': b[t.fund] += t.amount; break;
      case 'expense': b.AGL -= t.amount; break;            // all business purchases are paid from Tabung AGL
      case 'capital_out': b.AGL -= t.amount; break;        // owner withdraws capital (not an expense)
      case 'withdraw': b[t.fund] -= t.amount; break;       // withdrawal from Subuh / Salam
    }
  }
  for (const a of state.allocations) {
    if (upto && a.end > upto) continue;
    if (excludeAllocFrom && a.weekId >= excludeAllocFrom) continue;
    const inflow = allocInflow(a);
    for (const f of FUNDS) b[f] += inflow[f];
  }
  return b;
}

/** Sales cash collected but not yet distributed through a confirmed weekly allocation. */
export function pendingCash(state) {
  return sum(state.days, daySales) - sum(state.allocations, a => a.sales);
}

/* ------------------------------------------------------------------ */
/* Weekly allocation                                                   */
/* ------------------------------------------------------------------ */

export function weekIdOf(state, date) { return weekStart(date, state.settings.weekStartDow ?? 1); }

export function previousAllocation(state, weekId) {
  let best = null;
  for (const a of state.allocations) if (a.weekId < weekId && (!best || a.weekId > best.weekId)) best = a;
  return best;
}

/**
 * Calculate the weekly allocation for a week (deterministic).
 * Priority: 1) recover capital used this week + unrecovered capital from earlier weeks,
 *           2) top up Tabung AGL to the minimum capital for next week,
 *           3) only the remaining positive cash is split by percentage.
 */
export function computeAllocation(state, weekId, opts = {}) {
  const s = state.settings;
  const pct = opts.pct || s.pct;
  const minCapital = opts.minCapital ?? s.minCapital ?? 0;
  const start = weekId, end = addDays(weekId, 6);
  const sales = salesInRange(state, start, end);
  const expenses = expenseTotal(state, start, end);
  const surplus = sales - expenses;                         // "Lebihan Tunai"
  const prev = previousAllocation(state, weekId);
  const unrecoveredBefore = prev ? prev.unrecoveredAfter : 0;
  const recoveryNeed = expenses + unrecoveredBefore;
  const aglBefore = fundBalances(state, { upto: end, excludeAllocFrom: weekId }).AGL;

  const cash = sales;
  const recovery = Math.min(cash, recoveryNeed);
  const afterRecovery = cash - recovery;
  const capitalGap = Math.max(0, minCapital - (aglBefore + recovery));
  const topup = Math.min(afterRecovery, capitalGap);
  const distributable = afterRecovery - topup;
  const split = splitByPct(distributable, pct);

  return {
    weekId, start, end, sales, expenses, surplus,
    unrecoveredBefore, recoveryNeed, recovery, topup, distributable,
    toSubuh: split.SUBUH, toSalam: split.SALAM, toAGL: split.AGL,
    totalToAGL: recovery + topup + split.AGL,
    unrecoveredAfter: recoveryNeed - recovery,
    shortfallAfter: Math.max(0, capitalGap - topup),
    aglBefore, aglAfter: aglBefore + recovery + topup + split.AGL,
    pct: { ...pct }, minCapital
  };
}

export function weekHasActivity(state, weekId) {
  const end = addDays(weekId, 6);
  return state.days.some(d => d.date >= weekId && d.date <= end && daySales(d) > 0)
    || state.txns.some(t => t.type === 'expense' && t.date >= weekId && t.date <= end);
}

function activeUnconfirmed(state, today) {
  const confirmed = new Set(state.allocations.map(a => a.weekId));
  const weeks = new Set();
  for (const d of state.days) if (daySales(d) > 0) weeks.add(weekIdOf(state, d.date));
  for (const t of state.txns) if (t.type === 'expense') weeks.add(weekIdOf(state, t.date));
  return [...weeks].filter(w => !confirmed.has(w) && w <= weekIdOf(state, today)).sort();
}

/** Weeks with activity, not yet confirmed, after the latest confirmed week (oldest first). Includes the current week. */
export function unconfirmedWeeks(state, today) {
  const last = latestAllocation(state);
  return activeUnconfirmed(state, today).filter(w => !last || w > last.weekId);
}

/** Back-dated weeks that were missed but a later week is already confirmed (need user attention). */
export function orphanWeeks(state, today) {
  const last = latestAllocation(state);
  return last ? activeUnconfirmed(state, today).filter(w => w < last.weekId) : [];
}

/** Project all pending allocations in order (current settings), without saving anything. */
export function projectPending(state, today) {
  const tmp = { ...state, allocations: [...state.allocations] };
  const list = [];
  for (const w of unconfirmedWeeks(state, today)) {
    const a = computeAllocation(tmp, w);
    a.ready = a.end <= today;
    list.push(a); tmp.allocations.push(a);
  }
  const tot = { SUBUH: 0, SALAM: 0, AGL: 0, recovery: 0, topup: 0, sales: 0 };
  for (const a of list) { tot.SUBUH += a.toSubuh; tot.SALAM += a.toSalam; tot.AGL += a.totalToAGL; tot.recovery += a.recovery; tot.topup += a.topup; tot.sales += a.sales; }
  return { list, totals: tot };
}

export function canConfirmWeek(state, weekId, today) {
  if (state.allocations.some(a => a.weekId === weekId)) return { ok: false, msg: 'Agihan minggu ini sudah disahkan. Agihan berganda tidak dibenarkan.' };
  if (addDays(weekId, 6) > today) return { ok: false, msg: 'Minggu ini belum tamat. Agihan boleh disahkan pada hari terakhir minggu (Ahad) atau selepasnya.' };
  const later = state.allocations.some(a => a.weekId > weekId);
  if (later) return { ok: false, msg: 'Minggu kemudian sudah disahkan. Batalkan agihan minggu kemudian dahulu.' };
  const earlier = unconfirmedWeeks(state, today).filter(w => w < weekId);
  if (earlier.length) return { ok: false, msg: 'Sahkan agihan minggu sebelumnya dahulu (ikut turutan).' };
  return { ok: true };
}

export function confirmAllocation(state, weekId, today, nowIso) {
  const chk = canConfirmWeek(state, weekId, today);
  if (!chk.ok) throw new Error(chk.msg);
  const v = validatePct(state.settings.pct);
  if (!v.ok) throw new Error(v.msg);
  return { ...computeAllocation(state, weekId), confirmedAt: nowIso || new Date().toISOString() };
}

/** Has the underlying data changed since the allocation was confirmed? */
export function allocationDrift(state, a) {
  const end = addDays(a.weekId, 6);
  const sales = salesInRange(state, a.weekId, end);
  const expenses = expenseTotal(state, a.weekId, end);
  return { changed: sales !== a.sales || expenses !== a.expenses, sales, expenses, salesDiff: sales - a.sales, expDiff: expenses - a.expenses };
}

export function latestAllocation(state) { return previousAllocation(state, '9999-12-31'); }

/* ------------------------------------------------------------------ */
/* Statistics                                                          */
/* ------------------------------------------------------------------ */

export function rangeStats(state, from, to, today) {
  const dm = dayMap(state);
  let sales = 0, opDays = 0, closedDays = 0, unrecorded = 0, best = null;
  const lastDay = to < today ? to : today;
  const firstDay = state.settings.setupDate || '0000-00-00'; // days before the app was started are not "unrecorded"
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const rec = dm.get(d);
    if (rec && rec.status === 'open') {
      opDays++; sales += rec.sales || 0;
      if (!best || rec.sales > best.sales) best = { date: d, sales: rec.sales };
    } else if (rec && rec.status === 'closed') closedDays++;
    else if (d <= lastDay && d >= firstDay) unrecorded++;
  }
  const exps = expensesInRange(state, from, to);
  const expenses = sum(exps, t => t.amount);
  const byCat = {};
  for (const t of exps) { const c = t.category || 'Tanpa kategori'; byCat[c] = (byCat[c] || 0) + t.amount; }
  return {
    from, to, sales, opDays, closedDays, unrecorded, expenses, byCat,
    surplus: sales - expenses,
    avg: opDays ? Math.round(sales / opDays) : 0,
    best, purchaseCount: exps.length
  };
}

export function weekdayStats(state, from, to) {
  const agg = Array.from({ length: 7 }, (_, i) => ({ dow: i, total: 0, n: 0 }));
  for (const d of state.days) if (d.status === 'open' && d.date >= from && d.date <= to) { const w = dow(d.date); agg[w].total += d.sales || 0; agg[w].n++; }
  return agg.map(a => ({ ...a, avg: a.n ? Math.round(a.total / a.n) : 0 }));
}

export function percentChange(curr, prev) {
  if (!prev) return curr ? null : 0;
  return Math.round(((curr - prev) / Math.abs(prev)) * 1000) / 10;
}

/** Fund contributions / withdrawals within a date range (allocations counted by week end date). */
export function fundFlows(state, from, to) {
  const res = {};
  for (const f of FUNDS) res[f] = { in: 0, out: 0 };
  for (const a of state.allocations) if (a.end >= from && a.end <= to) { const i = allocInflow(a); for (const f of FUNDS) res[f].in += i[f]; }
  for (const t of state.txns) {
    if (t.date < from || t.date > to) continue;
    if (t.type === 'capital_in') res.AGL.in += t.amount;
    if (t.type === 'expense' || t.type === 'capital_out') res.AGL.out += t.amount;
    if (t.type === 'withdraw') res[t.fund].out += t.amount;
  }
  return res;
}

export function allocationTotals(state, from = '0000-00-00', to = '9999-12-31') {
  const list = state.allocations.filter(a => a.end >= from && a.end <= to);
  return {
    count: list.length,
    recovery: sum(list, a => a.recovery), topup: sum(list, a => a.topup),
    toSubuh: sum(list, a => a.toSubuh), toSalam: sum(list, a => a.toSalam), toAGL: sum(list, a => a.toAGL),
    distributable: sum(list, a => a.distributable)
  };
}

/** Total ever contributed to a fund (opening + allocations + owner capital for AGL). */
export function fundContributed(state, fund) {
  let t = 0;
  for (const x of state.txns) if ((x.type === 'opening' || x.type === 'capital_in') && x.fund === fund) t += x.amount;
  for (const a of state.allocations) t += allocInflow(a)[fund];
  return t;
}
export function fundWithdrawn(state, fund) {
  let t = 0;
  for (const x of state.txns) {
    if (fund === 'AGL' && (x.type === 'expense' || x.type === 'capital_out')) t += x.amount;
    if (x.type === 'withdraw' && x.fund === fund) t += x.amount;
  }
  return t;
}

/** Fund transaction history (newest first). */
export function fundHistory(state, fund) {
  const rows = [];
  for (const t of state.txns) {
    if (fund === 'AGL') {
      if (t.type === 'opening' && t.fund === 'AGL') rows.push({ date: t.date, label: 'Baki permulaan', amount: t.amount, id: t.id });
      if (t.type === 'capital_in') rows.push({ date: t.date, label: t.note || 'Tambahan modal pemilik', amount: t.amount, id: t.id });
      if (t.type === 'expense') rows.push({ date: t.date, label: 'Belian: ' + (t.category || 'Tanpa kategori'), amount: -t.amount, id: t.id });
      if (t.type === 'capital_out') rows.push({ date: t.date, label: 'Pengeluaran modal' + (t.reason ? ` (${t.reason})` : ''), amount: -t.amount, id: t.id });
    } else {
      if (t.type === 'opening' && t.fund === fund) rows.push({ date: t.date, label: 'Baki permulaan', amount: t.amount, id: t.id });
      if (t.type === 'withdraw' && t.fund === fund) rows.push({ date: t.date, label: 'Pengeluaran' + (t.reason ? ` (${t.reason})` : ''), amount: -t.amount, id: t.id });
    }
  }
  for (const a of state.allocations) {
    if (fund === 'AGL') {
      if (a.recovery) rows.push({ date: a.end, label: 'Pemulihan modal (minggu ' + fmtDate(a.start) + ')', amount: a.recovery, alloc: a.weekId });
      if (a.topup) rows.push({ date: a.end, label: 'Tambahan modal minimum', amount: a.topup, alloc: a.weekId });
      if (a.toAGL) rows.push({ date: a.end, label: 'Simpanan tambahan AGL', amount: a.toAGL, alloc: a.weekId });
    } else {
      const v = fund === 'SUBUH' ? a.toSubuh : a.toSalam;
      if (v) rows.push({ date: a.end, label: 'Agihan mingguan (' + fmtDate(a.start) + ')', amount: v, alloc: a.weekId });
    }
  }
  rows.sort((x, y) => (y.date.localeCompare(x.date)));
  return rows;
}

/** Fund balance at the end of each period (for trend charts). */
export function balanceSeries(state, fund, dates) {
  return dates.map(d => fundBalances(state, { upto: d })[fund]);
}

/* ------------------------------------------------------------------ */
/* Optional inventory (stok)                                           */
/* ------------------------------------------------------------------ */

export function inventoryMonth(state, ym) {
  const from = monthStart(ym), to = monthEnd(ym);
  const prevRec = state.stock.filter(s => s.month < ym).sort((a, b) => b.month.localeCompare(a.month))[0];
  const opening = prevRec ? prevRec.closing : (state.settings.openingStock || 0);
  const rec = state.stock.find(s => s.month === ym);
  const exps = expensesInRange(state, from, to);
  const purchases = sum(exps.filter(t => STOCK_CATEGORIES.includes(t.category || '')), t => t.amount);
  const equipment = sum(exps.filter(t => EQUIPMENT_CATEGORIES.includes(t.category)), t => t.amount);
  const operating = sum(exps, t => t.amount) - purchases - equipment;
  const sales = salesInRange(state, from, to);
  if (!rec) return { ym, opening, purchases, operating, equipment, sales, closing: null, cogs: null, profit: null };
  const cogs = opening + purchases - rec.closing;
  return { ym, opening, purchases, operating, equipment, sales, closing: rec.closing, cogs, profit: sales - cogs - operating };
}

/* ------------------------------------------------------------------ */
/* Fixed monthly expenses                                              */
/* ------------------------------------------------------------------ */

/** Returns new expense transactions that are due and not yet created (duplicate-safe via fixedKey). */
export function dueFixedExpenses(state, today) {
  const existing = new Set(state.txns.filter(t => t.fixedKey).map(t => t.fixedKey));
  const out = [];
  for (const fx of state.settings.fixedExpenses || []) {
    if (!fx.active || !fx.amount || !fx.startMonth) continue;
    for (let ym = fx.startMonth; ym <= monthKey(today); ym = addMonths(ym, 1)) {
      const day = Math.min(fx.day || 1, daysInMonth(ym));
      const date = `${ym}-${String(day).padStart(2, '0')}`;
      const key = `${fx.id}:${ym}`;
      if (date > today || existing.has(key)) continue;
      out.push({ type: 'expense', fund: 'AGL', date, amount: fx.amount, category: fx.category || 'Lain-lain', note: fx.name + ' (bulanan tetap)', fixedKey: key });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Backup validation                                                   */
/* ------------------------------------------------------------------ */

export function validateBackupData(data) {
  const errs = [];
  if (!data || typeof data !== 'object') return ['Fail bukan sandaran AGL yang sah.'];
  for (const k of ['days', 'txns', 'allocations', 'stock']) if (!Array.isArray(data[k])) errs.push(`Bahagian "${k}" tiada atau rosak.`);
  if (!data.settings || typeof data.settings !== 'object') errs.push('Tetapan tiada dalam sandaran.');
  if (errs.length) return errs;
  const intOk = v => Number.isInteger(v) && v >= 0 && v <= 1e11;
  data.days.forEach((d, i) => { if (!isValidDate(d.date) || !['open', 'closed'].includes(d.status) || !intOk(d.sales || 0)) errs.push(`Rekod jualan #${i + 1} tidak sah.`); });
  const types = ['opening', 'capital_in', 'expense', 'capital_out', 'withdraw'];
  data.txns.forEach((t, i) => { if (!t.id || !isValidDate(t.date) || !types.includes(t.type) || !intOk(t.amount)) errs.push(`Transaksi #${i + 1} tidak sah.`); });
  data.allocations.forEach((a, i) => { if (!isValidDate(a.weekId) || !intOk(a.sales) || !intOk(a.toSubuh) || !intOk(a.toSalam)) errs.push(`Agihan #${i + 1} tidak sah.`); });
  return errs.slice(0, 10);
}
