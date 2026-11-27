/*
 * Tiny dependency-free SVG charts (work offline). Tap a bar/point to see its value.
 */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function niceMax(v) {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
function short(sen) {
  const rm = sen / 100, a = Math.abs(rm);
  if (a >= 1e6) return (rm / 1e6).toFixed(1).replace(/\.0$/, '') + 'j';
  if (a >= 1e3) return (rm / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(Math.round(rm));
}
function wrap(svg, legend = '', empty = false) {
  if (empty) return `<div class="chart empty-chart">Tiada data lagi untuk carta ini.</div>`;
  return `<div class="chart">${legend}<div class="chart-tip">Sentuh carta untuk melihat nilai</div>${svg}</div>`;
}
function legendHtml(series) {
  return `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
}

const W = 340, H = 180, PL = 34, PR = 6, PT = 10, PB = 26;

function axes(min, max, labels, every) {
  let g = '';
  for (let i = 0; i <= 3; i++) {
    const v = min + (max - min) * i / 3;
    const y = PT + (H - PT - PB) * (1 - i / 3);
    g += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" class="grid"/><text x="${PL - 4}" y="${y + 3}" class="ax" text-anchor="end">${short(v)}</text>`;
  }
  const n = labels.length, bw = (W - PL - PR) / n;
  labels.forEach((l, i) => { if (i % every === 0) g += `<text x="${PL + bw * i + bw / 2}" y="${H - 8}" class="ax" text-anchor="middle">${esc(l)}</text>`; });
  return g;
}

/** series: [{name, color, values:[sen]}], tips: [string] per index (optional per series via fmt) */
export function barChart({ labels, series, fmt, every = 1 }) {
  const all = series.flatMap(s => s.values);
  if (!all.some(v => v)) return wrap('', '', true);
  const min = Math.min(0, ...all), max = niceMax(Math.max(...all, 1));
  const lo = min < 0 ? -niceMax(-min) : 0;
  const n = labels.length, bw = (W - PL - PR) / n, gw = bw * 0.78, sw = gw / series.length;
  const y = v => PT + (H - PT - PB) * (1 - (v - lo) / (max - lo));
  let bars = '';
  labels.forEach((l, i) => series.forEach((s, k) => {
    const v = s.values[i] || 0; const y0 = y(0), y1 = y(v);
    const x = PL + bw * i + (bw - gw) / 2 + sw * k;
    bars += `<rect x="${x.toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${Math.max(1, sw - 1).toFixed(1)}" height="${Math.max(v ? 1 : 0, Math.abs(y1 - y0)).toFixed(1)}" rx="2" fill="${s.color}" data-tip="${esc(l + ' · ' + s.name + ': ' + fmt(v))}"/>`;
  }));
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img">${axes(lo, max, labels, every)}${bars}</svg>`;
  return wrap(svg, series.length > 1 ? legendHtml(series) : '');
}

export function lineChart({ labels, series, fmt, every = 1 }) {
  const all = series.flatMap(s => s.values);
  if (!all.some(v => v)) return wrap('', '', true);
  const lo = Math.min(0, ...all) < 0 ? -niceMax(-Math.min(...all)) : 0;
  const max = niceMax(Math.max(...all, 1));
  const n = labels.length, bw = (W - PL - PR) / n;
  const y = v => PT + (H - PT - PB) * (1 - (v - lo) / (max - lo));
  let g = '';
  for (const s of series) {
    const pts = s.values.map((v, i) => [PL + bw * i + bw / 2, y(v || 0)]);
    g += `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => p.map(c => c.toFixed(1)).join(',')).join(' ')}"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${s.color}" data-tip="${esc(labels[i] + ' · ' + s.name + ': ' + fmt(s.values[i] || 0))}"/>`; });
  }
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img">${axes(lo, max, labels, every)}${g}</svg>`;
  return wrap(svg, series.length > 1 ? legendHtml(series) : '');
}

export function donut({ items, fmt, center = '' }) {
  const total = items.reduce((a, b) => a + Math.max(0, b.value), 0);
  if (!total) return wrap('', '', true);
  const R = 60, r = 38, cx = 80, cy = 80;
  let a0 = -Math.PI / 2, g = '';
  for (const it of items) {
    const v = Math.max(0, it.value); if (!v) continue;
    const frac = v / total;
    if (frac >= 0.9999) { g += `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${it.color}" stroke-width="${R - r}" data-tip="${esc(it.label + ': ' + fmt(v) + ' (100%)')}"/>`; continue; }
    const a1 = a0 + frac * Math.PI * 2, large = frac > 0.5 ? 1 : 0;
    const p = (rad, a) => `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
    g += `<path d="M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z" fill="${it.color}" data-tip="${esc(it.label + ': ' + fmt(v) + ' (' + (frac * 100).toFixed(1) + '%)')}"/>`;
    a0 = a1;
  }
  const svg = `<svg viewBox="0 0 160 160" class="donut" role="img">${g}<text x="80" y="84" text-anchor="middle" class="donut-c">${esc(center)}</text></svg>`;
  const legend = `<div class="legend col">${items.map(it => `<span><i style="background:${it.color}"></i>${esc(it.label)}<b>${fmt(it.value)}</b></span>`).join('')}</div>`;
  return `<div class="chart donut-wrap"><div class="chart-tip">Sentuh carta untuk melihat nilai</div><div class="donut-row">${svg}${legend}</div></div>`;
}

/** One global tap handler for all charts. */
export function initChartTips(root = document) {
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tip]'); if (!t) return;
    const c = t.closest('.chart'); if (!c) return;
    const tip = c.querySelector('.chart-tip'); if (tip) { tip.textContent = t.getAttribute('data-tip'); tip.classList.add('on'); }
    c.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); t.classList.add('sel');
  });
}
