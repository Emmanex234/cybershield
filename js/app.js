import { analyze } from './scanner.js';
import { rate } from './password.js';
import * as db from './db.js';
import { bars, line } from './charts.js';
import { makePDF } from './pdf.js';
import { QUIZ } from './quiz.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = { Low: 'text-neon', Medium: 'text-yellow-400', High: 'text-red-500' };
const HEX = { Low: '#39ff14', Medium: '#facc15', High: '#ef4444' };
const REC = {
  Low: 'No strong indicators found, but heuristics are not proof. Verify the sender and avoid entering credentials unless certain.',
  Medium: 'Treat with caution. Do not enter credentials; reach the service by typing its official address yourself.',
  High: 'Do not open or submit data. Report the message and delete it.'
};
let scans = [];

/* ---------- navigation ---------- */
const view = () => ($(`#view-${location.hash.slice(1)}`) ? location.hash.slice(1) : 'dashboard');
async function route() {
  const v = view();
  $$('.view').forEach(e => e.classList.toggle('hidden', e.id !== 'view-' + v));
  $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === v));
  await refresh();
}
async function refresh() {
  try { scans = (await db.allScans()).sort((a, b) => b.time - a.time); }
  catch { scans = []; $('#db-warn').classList.remove('hidden'); }
  stats();
  const v = view();
  if (v === 'history') hist();
  if (v === 'analytics') charts();
}

/* ---------- dashboard ---------- */
function stats() {
  const c = { Low: 0, Medium: 0, High: 0 };
  scans.forEach(s => c[s.level]++);
  $('#s-total').textContent = scans.length;
  $('#s-low').textContent = c.Low; $('#s-med').textContent = c.Medium; $('#s-high').textContent = c.High;
  $('#s-avg').textContent = scans.length ? Math.round(scans.reduce((a, s) => a + s.score, 0) / scans.length) : 0;
  $('#recent').innerHTML = scans.slice(0, 5).map(s => `<li class="flex justify-between gap-2 border-b border-neon/10 py-1"><span class="break-all">${esc(s.url)}</span><span class="${COL[s.level]}">${s.score}</span></li>`).join('') || '<li class="text-green-600">No scans yet. Run one in the URL Scanner.</li>';
}
const TERM = ['$ cybershield --init', '[ok] heuristic engine loaded', '[ok] local IndexedDB vault mounted', '[ok] scanned URLs are never visited', '$ awaiting target'];
(function typeTerm(i = 0, j = 0) {
  const t = $('#term');
  if (!t || i >= TERM.length) return;
  t.textContent = TERM.slice(0, i).join('\n') + (i ? '\n' : '') + TERM[i].slice(0, j) + '█';
  j < TERM[i].length ? setTimeout(() => typeTerm(i, j + 1), 25) : setTimeout(() => typeTerm(i + 1, 0), 300);
})();

/* ---------- scanner ---------- */
$('#scan-form').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#scan-err'); err.textContent = '';
  try {
    const r = analyze($('#scan-url').value);
    try { r.id = await db.addScan({ ...r }); } catch { err.textContent = 'Result shown, but could not be saved (IndexedDB unavailable).'; }
    renderResult(r); await refresh();
  } catch (x) { err.textContent = x.message; }
});
function renderResult(r) {
  $('#result').innerHTML = `<div class="card mt-4"><div class="flex flex-wrap items-center justify-between gap-2"><p class="break-all">${esc(r.url)}</p><p class="glow text-3xl font-bold ${COL[r.level]}">${r.score}/100 ${r.level}</p></div>
  <div class="my-3 h-2 rounded bg-zinc-800"><div id="bar" class="h-2 rounded" style="width:0"></div></div>
  <h3 class="mb-1 text-neon">Detected indicators</h3><ul class="list-inside list-disc space-y-1">${r.findings.map(f => `<li>${esc(f.msg)} <span class="text-green-600">(+${f.pts})</span></li>`).join('') || '<li>No indicators matched.</li>'}</ul>
  <p class="mt-3 text-sm"><b class="text-neon">Recommendation:</b> ${esc(REC[r.level])}</p>
  <button id="dl-one" class="btn mt-3">Download PDF report</button></div>`;
  const b = $('#bar'); b.style.background = HEX[r.level]; requestAnimationFrame(() => (b.style.width = r.score + '%'));
  $('#dl-one').onclick = () => download([r]);
}

/* ---------- password ---------- */
$('#pw').addEventListener('input', e => {
  const r = rate(e.target.value), m = $('#pw-bar');
  const cols = ['#ef4444', '#f97316', '#facc15', '#84cc16', '#39ff14'];
  m.style.width = r.idx < 0 ? '0' : (r.idx + 1) * 20 + '%'; m.style.background = cols[r.idx] || '#000';
  $('#pw-label').textContent = r.idx < 0 ? '' : `${r.label} (~${r.bits} bits of entropy)`;
  $('#pw-tips').innerHTML = r.tips.map(t => `<li>${esc(t)}</li>`).join('');
});

/* ---------- history & reports ---------- */
function hist() {
  const q = $('#h-q').value.toLowerCase(), l = $('#h-l').value;
  const rows = scans.filter(s => (!l || s.level === l) && s.url.toLowerCase().includes(q));
  $('#h-body').innerHTML = rows.map(s => `<tr class="border-t border-neon/20"><td class="break-all p-2">${esc(s.url)}</td><td class="p-2 ${COL[s.level]}">${s.score} ${s.level}</td><td class="whitespace-nowrap p-2">${new Date(s.time).toLocaleString()}</td><td class="whitespace-nowrap p-2"><button class="btn !px-2 !py-1" data-pdf="${s.id}">PDF</button> <button class="btn !px-2 !py-1" data-del="${s.id}">Delete</button></td></tr>`).join('') || '<tr><td class="p-3" colspan="4">No records.</td></tr>';
}
$('#h-q').oninput = $('#h-l').onchange = hist;
$('#h-body').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.del) { await db.delScan(+b.dataset.del); await refresh(); }
  if (b.dataset.pdf) download(scans.filter(s => s.id === +b.dataset.pdf));
});
$('#h-all').onclick = () => scans.length ? download(scans) : alert('No scans to report yet.');
$('#h-clear').onclick = async () => { if (confirm('Delete ALL scan records?')) { await db.clearScans(); await refresh(); } };
function download(list) {
  const L = ['CYBERSHIELD SECURITY REPORT', 'Generated: ' + new Date().toLocaleString(), '',
    'DISCLAIMER: Heuristic risk scores cannot guarantee a website is safe or malicious.', '='.repeat(60)];
  list.forEach((r, i) => {
    L.push('', `#${i + 1} URL: ${r.url}`, `Risk score: ${r.score}/100 (${r.level})   Scanned: ${new Date(r.time).toLocaleString()}`, 'Indicators:');
    (r.findings.length ? r.findings : [{ pts: 0, msg: 'None detected' }]).forEach(f => L.push(`  - [+${f.pts}] ${f.msg}`));
    L.push('Recommendation: ' + REC[r.level]);
  });
  const a = document.createElement('a'); a.href = URL.createObjectURL(makePDF(L)); a.download = 'cybershield-report.pdf'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- analytics ---------- */
function charts() {
  const c = { Low: 0, Medium: 0, High: 0 }, ind = {};
  scans.forEach(s => { c[s.level]++; s.findings.forEach(f => (ind[f.id] = (ind[f.id] || 0) + 1)); });
  bars($('#c-risk'), Object.keys(c), Object.values(c), Object.values(HEX));
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
  line($('#c-trend'), days.map(d => `${d.getMonth() + 1}/${d.getDate()}`), days.map(d => scans.filter(s => s.time >= +d && s.time < +d + 864e5).length));
  const top = Object.entries(ind).sort((a, b) => b[1] - a[1]).slice(0, 6);
  bars($('#c-ind'), top.map(t => t[0]), top.map(t => t[1]), ['#39ff14', '#22d3ee', '#facc15', '#f97316', '#ef4444', '#a78bfa']);
}
addEventListener('resize', () => view() === 'analytics' && charts());

/* ---------- quiz ---------- */
let qi = 0, sc = 0;
function quiz() {
  const box = $('#quiz');
  if (qi >= QUIZ.length) {
    box.innerHTML = `<p class="glow text-2xl text-neon">Score: ${sc}/${QUIZ.length}</p><button id="qr" class="btn mt-3">Retry</button>`;
    $('#qr').onclick = () => { qi = sc = 0; quiz(); }; return;
  }
  const q = QUIZ[qi];
  box.innerHTML = `<p class="mb-3">${qi + 1}/${QUIZ.length}. ${esc(q.q)}</p>` + q.a.map((a, i) => `<button class="btn mb-2 block w-full text-left" data-a="${i}">${esc(a)}</button>`).join('') + '<div id="qf" class="mt-2"></div>';
  box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const ok = +b.dataset.a === q.c; if (ok) sc++;
    box.querySelectorAll('[data-a]').forEach(x => (x.disabled = true));
    $('#qf').innerHTML = `<p class="${ok ? 'text-neon' : 'text-red-500'}">${ok ? 'Correct.' : 'Incorrect.'} ${esc(q.e)}</p><button id="qn" class="btn mt-2">Next</button>`;
    $('#qn').onclick = () => { qi++; quiz(); };
  });
}

addEventListener('hashchange', route);
quiz(); route();
