// Run: node tests/finance.test.mjs
import * as F from '../js/finance.js';

let pass = 0, fail = 0;
function eq(actual, expected, name) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass++; else { fail++; console.log(`  ✗ ${name}\n      expected ${JSON.stringify(expected)}\n      got      ${JSON.stringify(actual)}`); }
}
function section(t) { console.log('\n• ' + t); }
let idc = 0;
function newState(opts = {}) {
  const s = { settings: { ...F.defaultSettings(), setupDone: true, setupDate: '2026-11-02', minCapital: 100000, ...opts }, days: [], txns: [], allocations: [], stock: [] };
  return s;
}
const RM = n => Math.round(n * 100);
function opening(s, fund, rm, date = '2026-11-02') { s.txns.push({ id: 't' + (++idc), type: 'opening', fund, amount: RM(rm), date }); }
function sale(s, date, rm) { s.days = s.days.filter(d => d.date !== date); s.days.push({ date, status: 'open', sales: RM(rm) }); }
function cuti(s, date) { s.days = s.days.filter(d => d.date !== date); s.days.push({ date, status: 'closed', sales: 0 }); }
function expense(s, date, rm, category = '') { const t = { id: 't' + (++idc), type: 'expense', fund: 'AGL', amount: RM(rm), date, category }; s.txns.push(t); return t; }
function confirm(s, weekId, today = '2026-12-31') { const a = F.confirmAllocation(s, weekId, today, '2026-01-01T00:00:00Z'); s.allocations.push(a); return a; }

/* ---------------------------------------------------------------- */
section('Money parsing & formatting');
eq(F.toSen('12'), 1200, '12');
eq(F.toSen('12.5'), 1250, '12.5');
eq(F.toSen('1,234.56'), 123456, 'thousands');
eq(F.toSen('RM 45.10'), 4510, 'RM prefix');
eq(F.toSen('45,10'), 4510, 'decimal comma');
eq(F.toSen('0'), 0, 'zero sales allowed');
eq(isNaN(F.toSen('-5')), true, 'negative rejected');
eq(isNaN(F.toSen('1.234')), true, '3 decimals rejected');
eq(isNaN(F.toSen('abc')), true, 'text rejected');
eq(isNaN(F.toSen('')), true, 'empty rejected');
eq(F.toSen(0.1 + 0.2), 30, 'float input rounded');
eq(F.fmtRM(123456), 'RM 1,234.56', 'format');
eq(F.fmtRM(-5000), '-RM 50.00', 'negative format');

section('Dates (Asia/Kuala_Lumpur, Monday-Sunday week)');
eq(F.todayKL(new Date('2026-11-27T17:30:00Z')), '2026-11-28', 'UTC 17:30 = next day in KL');
eq(F.weekStart('2026-11-27'), '2026-11-23', 'Friday -> Monday');
eq(F.weekStart('2026-11-29'), '2026-11-23', 'Sunday belongs to same week');
eq(F.weekStart('2026-11-30'), '2026-11-30', 'Monday starts week');
eq(F.weekStart('2026-11-27', 0), '2026-11-22', 'Sunday-start week option');
eq(F.daysInMonth('2028-02'), 29, 'leap year');

section('Percent split always sums exactly');
eq(F.splitByPct(120000, { SUBUH: 50, SALAM: 30, AGL: 20 }), { SUBUH: 60000, SALAM: 36000, AGL: 24000 }, 'RM1200 split');
eq(F.splitByPct(1, { SUBUH: 50, SALAM: 50, AGL: 0 }), { SUBUH: 1, SALAM: 0, AGL: 0 }, '1 sen no negative');
const odd = F.splitByPct(100001, { SUBUH: 33.33, SALAM: 33.33, AGL: 33.34 });
eq(odd.SUBUH + odd.SALAM + odd.AGL, 100001, 'odd split sums exactly');
eq(F.validatePct({ SUBUH: 50, SALAM: 30, AGL: 20 }).ok, true, '100% valid');
eq(F.validatePct({ SUBUH: 50, SALAM: 30, AGL: 30 }).ok, false, '110% invalid');
eq(F.validatePct({ SUBUH: 33.33, SALAM: 33.33, AGL: 33.34 }).ok, true, 'decimal pct valid');

/* ---------------------------------------------------------------- */
section('Spec example: sales RM2,000, expenses RM800, minimum capital satisfied');
{
  const s = newState({ minCapital: RM(1000) });
  opening(s, 'AGL', 1500); opening(s, 'SUBUH', 0); opening(s, 'SALAM', 0);
  sale(s, '2026-11-02', 700); cuti(s, '2026-11-03'); sale(s, '2026-11-04', 650); sale(s, '2026-11-05', 650);
  expense(s, '2026-11-02', 500, 'Ayam'); expense(s, '2026-11-02', 300); // second without category
  const a = F.computeAllocation(s, '2026-11-02');
  eq(a.sales, RM(2000), 'weekly sales');
  eq(a.expenses, RM(800), 'weekly expenses');
  eq(a.surplus, RM(1200), 'Lebihan Tunai');
  eq(a.recovery, RM(800), 'capital recovery');
  eq(a.topup, 0, 'no top-up needed');
  eq([a.toSubuh, a.toSalam, a.toAGL], [RM(600), RM(360), RM(240)], 'Subuh 600 / Salam 360 / AGL 240');
  eq(a.totalToAGL, RM(1040), 'total returned to AGL = 1040');
  eq(a.recovery + a.topup + a.toSubuh + a.toSalam + a.toAGL, RM(2000), 'total allocation = RM2,000');
  eq(F.fundBalances(s).AGL, RM(700), 'AGL before confirm: 1500 - 800');
  eq(F.pendingCash(s), RM(2000), 'pending sales cash before confirm');
  confirm(s, '2026-11-02');
  const b = F.fundBalances(s);
  eq(b, { AGL: RM(1740), SUBUH: RM(600), SALAM: RM(360) }, 'balances after confirm (no double counting)');
  eq(F.pendingCash(s), 0, 'no pending cash after confirm');
  // Total money conservation: opening + sales - expenses = sum of funds + pending
  eq(b.AGL + b.SUBUH + b.SALAM + F.pendingCash(s), RM(1500 + 2000 - 800), 'money conservation');
}

section('Duplicate weekly allocation prevented');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 100); sale(s, '2026-11-02', 100);
  confirm(s, '2026-11-02');
  let err = null; try { confirm(s, '2026-11-02'); } catch (e) { err = e.message; }
  eq(!!err && err.includes('berganda'), true, 'second confirm throws');
  eq(s.allocations.length, 1, 'still one allocation');
}

section('Week not finished cannot be confirmed; order enforced');
{
  const s = newState({ minCapital: 0 });
  sale(s, '2026-11-02', 100); sale(s, '2026-11-09', 100);
  eq(F.canConfirmWeek(s, '2026-11-02', '2026-11-05').ok, false, 'Thursday: week not finished');
  eq(F.canConfirmWeek(s, '2026-11-02', '2026-11-08').ok, true, 'Sunday: allowed');
  eq(F.canConfirmWeek(s, '2026-11-09', '2026-11-20').ok, false, 'cannot skip earlier pending week');
  eq(F.unconfirmedWeeks(s, '2026-11-20'), ['2026-11-02', '2026-11-09'], 'pending weeks list');
}

section('Pending projection & back-dated (orphan) weeks');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 1000);
  sale(s, '2026-11-02', 1000); expense(s, '2026-11-02', 400);
  sale(s, '2026-11-09', 500);
  const p = F.projectPending(s, '2026-11-20');
  eq(p.list.map(a => a.weekId), ['2026-11-02', '2026-11-09'], 'two pending weeks projected in order');
  eq(p.totals.SUBUH, RM(300 + 250), 'pending Subuh total');
  eq(p.totals.SUBUH + p.totals.SALAM + p.totals.AGL, RM(1500), 'pending totals = sales');
  eq(s.allocations.length, 0, 'projection saves nothing');
  confirm(s, '2026-11-02'); confirm(s, '2026-11-09');
  expense(s, '2026-10-27', 50); // back-dated into an older, never-allocated week
  eq(F.orphanWeeks(s, '2026-11-20'), ['2026-10-26'], 'orphan week detected');
  sale(s, '2026-11-16', 200);
  eq(F.canConfirmWeek(s, '2026-11-16', '2026-11-22').ok, true, 'orphan does not block new weeks');
}

section('Records back-dated before the setup date still see opening balances');
{
  const s = newState({ minCapital: RM(1000), setupDate: '2026-11-27' });
  opening(s, 'AGL', 1500, '2026-11-27');
  sale(s, '2026-11-16', 1300); expense(s, '2026-11-16', 400);
  const a = F.computeAllocation(s, '2026-11-16');
  eq(a.aglBefore, RM(1100), 'AGL before = 1500 - 400 (not -400)');
  eq(a.topup, 0, 'no false top-up');
  eq(a.distributable, RM(900), 'surplus distributed correctly');
}

section('Business loss: expenses > sales, unrecovered capital carried forward');
{
  const s = newState({ minCapital: RM(500) });
  opening(s, 'AGL', 1000);
  expense(s, '2026-11-02', 900); sale(s, '2026-11-02', 300); // loss week
  const a1 = confirm(s, '2026-11-02');
  eq(a1.surplus, RM(-600), 'negative Lebihan Tunai');
  eq(a1.recovery, RM(300), 'recover only what was sold');
  eq([a1.toSubuh, a1.toSalam, a1.toAGL], [0, 0, 0], 'nothing distributed in a loss');
  eq(a1.unrecoveredAfter, RM(600), 'RM600 unrecovered carried');
  eq(F.fundBalances(s).AGL, RM(400), 'AGL = 1000-900+300');
  // Next week: good week, no expenses
  sale(s, '2026-11-09', 1000);
  const a2 = confirm(s, '2026-11-09');
  eq(a2.recoveryNeed, RM(600), 'previous unrecovered counted');
  eq(a2.recovery, RM(600), 'recovered first');
  eq(a2.topup, 0, 'AGL back to 1000 >= 500');
  eq(a2.distributable, RM(400), 'only remainder distributed');
  eq(F.fundBalances(s).AGL, RM(1000 + 80), 'AGL restored + 20% of 400');
}

section('Insufficient business capital: top-up before any distribution');
{
  const s = newState({ minCapital: RM(1000) });
  opening(s, 'AGL', 200); opening(s, 'SALAM', 5000);
  sale(s, '2026-11-02', 500);
  const a = F.computeAllocation(s, '2026-11-02');
  eq(a.recovery, 0, 'nothing to recover');
  eq(a.topup, RM(500), 'all cash tops up AGL');
  eq(a.distributable, 0, 'no distribution when capital short');
  eq(a.shortfallAfter, RM(300), 'still RM300 below minimum');
  eq(F.fundBalances(s).SALAM, RM(5000), 'Tabung Salam never used to cover capital');
}

section('Zero sales week & holidays');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 500);
  sale(s, '2026-11-02', 0); cuti(s, '2026-11-03'); cuti(s, '2026-11-04');
  const st = F.rangeStats(s, '2026-11-02', '2026-11-08', '2026-11-08');
  eq(st.opDays, 1, 'zero-sales day still an operating day');
  eq(st.closedDays, 2, 'two holidays');
  eq(st.unrecorded, 4, 'unrecorded days not treated as holidays');
  eq(F.weekHasActivity(s, '2026-11-02'), false, 'no activity -> no allocation needed');
}

section('Average per operating day excludes holidays & unrecorded days');
{
  const s = newState();
  sale(s, '2026-11-02', 600); sale(s, '2026-11-04', 400); cuti(s, '2026-11-03'); sale(s, '2026-11-07', 500); // Saturday operation
  const st = F.rangeStats(s, '2026-11-01', '2026-11-30', '2026-11-30');
  eq(st.avg, RM(500), 'avg = 1500/3');
  eq(st.best, { date: '2026-11-02', sales: RM(600) }, 'highest sales day');
  const wd = F.weekdayStats(s, '2026-11-01', '2026-11-30');
  eq(wd[1].avg, RM(600), 'Monday avg');
  eq(wd[6].n, 1, 'Saturday counted (flexible days)');
}

section('Editing & deleting records recalculates automatically');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 1000);
  sale(s, '2026-11-02', 500); const e = expense(s, '2026-11-02', 200);
  eq(F.computeAllocation(s, '2026-11-02').distributable, RM(300), 'before edit');
  sale(s, '2026-11-02', 700); // edit (replace, not duplicate)
  eq(s.days.length, 1, 'edit does not duplicate sales record');
  eq(F.computeAllocation(s, '2026-11-02').distributable, RM(500), 'after editing sales');
  s.txns = s.txns.filter(t => t.id !== e.id);
  eq(F.computeAllocation(s, '2026-11-02').distributable, RM(700), 'after deleting expense');
  eq(F.fundBalances(s).AGL, RM(1000), 'AGL restored after delete');
  // Drift detection after confirmation
  const a = confirm(s, '2026-11-02');
  sale(s, '2026-11-04', 100);
  const d = F.allocationDrift(s, a);
  eq([d.changed, d.salesDiff], [true, RM(100)], 'change after confirm detected');
  eq(F.pendingCash(s), RM(100), 'new sales show as pending cash');
}

section('Changing percentages affects future allocations only');
{
  const s = newState({ minCapital: 0 });
  sale(s, '2026-11-02', 1000);
  const a1 = confirm(s, '2026-11-02');
  s.settings.pct = { SUBUH: 40, SALAM: 40, AGL: 20 };
  sale(s, '2026-11-09', 1000);
  const a2 = confirm(s, '2026-11-09');
  eq([a1.toSubuh, a1.toSalam], [RM(500), RM(300)], 'old week keeps old %');
  eq([a2.toSubuh, a2.toSalam], [RM(400), RM(400)], 'new week uses new %');
  eq(F.fundBalances(s).SUBUH, RM(900), 'Subuh total');
}

section('Withdrawals & owner capital');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 1000); opening(s, 'SUBUH', 300);
  s.txns.push({ id: 'w1', type: 'withdraw', fund: 'SUBUH', amount: RM(100), date: '2026-11-03', reason: 'Dapur' });
  s.txns.push({ id: 'c1', type: 'capital_in', fund: 'AGL', amount: RM(500), date: '2026-11-03' });
  s.txns.push({ id: 'c2', type: 'capital_out', fund: 'AGL', amount: RM(200), date: '2026-11-04' });
  const b = F.fundBalances(s);
  eq([b.AGL, b.SUBUH], [RM(1300), RM(200)], 'balances after withdrawals/capital');
  sale(s, '2026-11-02', 400);
  const a = F.computeAllocation(s, '2026-11-02');
  eq(a.sales, RM(400), 'owner capital is NOT sales');
  eq(a.expenses, 0, 'capital withdrawal is NOT an expense');
  eq(F.fundContributed(s, 'SUBUH'), RM(300), 'Subuh contributed');
  eq(F.fundWithdrawn(s, 'SUBUH'), RM(100), 'Subuh withdrawn');
}

section('Multiple expenses same day; weekly stock purchase not double-deducted');
{
  const s = newState({ minCapital: 0 });
  opening(s, 'AGL', 2000);
  expense(s, '2026-11-02', 400, 'Ayam'); expense(s, '2026-11-02', 100, 'Tepung'); expense(s, '2026-11-02', 50, 'Gas');
  eq(F.fundBalances(s).AGL, RM(1450), 'deducted once each');
  const st = F.rangeStats(s, '2026-11-02', '2026-11-08', '2026-11-08');
  eq(st.byCat, { Ayam: RM(400), Tepung: RM(100), Gas: RM(50) }, 'by category');
  sale(s, '2026-11-02', 1000);
  confirm(s, '2026-11-02');
  eq(F.fundBalances(s).AGL, RM(1450 + 550 + 90), 'recovery restores exactly what was spent');
}

section('Fixed monthly expenses are generated once');
{
  const s = newState();
  s.settings.fixedExpenses = [{ id: 'fx1', name: 'Sewa tapak', category: 'Sewa tapak', amount: RM(150), day: 31, startMonth: '2026-09', active: true }];
  const due = F.dueFixedExpenses(s, '2026-11-15');
  eq(due.map(d => d.date), ['2026-09-30', '2026-10-31'], 'clamps day; skips future date');
  due.forEach((t, i) => s.txns.push({ ...t, id: 'fx' + i }));
  eq(F.dueFixedExpenses(s, '2026-11-15').length, 0, 'no duplicates');
}

section('Optional inventory');
{
  const s = newState({ openingStock: RM(200) });
  sale(s, '2026-11-02', 3000);
  expense(s, '2026-11-02', 1000, 'Ayam'); expense(s, '2026-11-03', 100, 'Gas'); expense(s, '2026-11-04', 300, 'Peralatan');
  let inv = F.inventoryMonth(s, '2026-11');
  eq(inv.cogs, null, 'no closing -> no estimate');
  s.stock.push({ month: '2026-11', closing: RM(300) });
  inv = F.inventoryMonth(s, '2026-11');
  eq(inv.cogs, RM(900), 'COGS = 200 + 1000 - 300');
  eq(inv.profit, RM(3000 - 900 - 100), 'profit excludes equipment');
  eq(F.inventoryMonth(s, '2026-12').opening, RM(300), 'closing carries to next month');
}

section('Backup validation');
{
  const s = newState(); sale(s, '2026-11-02', 10); opening(s, 'AGL', 5);
  eq(F.validateBackupData(s), [], 'valid state');
  eq(F.validateBackupData({ days: [] }).length > 0, true, 'broken backup rejected');
  eq(F.validateBackupData({ ...s, days: [{ date: '2026-13-01', status: 'open', sales: 1 }] }).length, 1, 'invalid date rejected');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
