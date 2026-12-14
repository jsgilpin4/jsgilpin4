#!/usr/bin/env node
// Renders every SVG in ../assets for the jsgilpin4 profile README (light + dark variants).
//
//   node scripts/generate.mjs            fetch live GitHub numbers, write assets/*.svg + assets/data.json
//   node scripts/generate.mjs --offline  reuse assets/data.json, only re-render
//
// Auth: uses $GITHUB_TOKEN if set (GitHub Actions), else `gh auth token`, else unauthenticated.
// If fetching fails, the last good numbers in assets/data.json are kept.
// No npm dependencies. Node >= 20.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const DATA_FILE = path.join(ASSETS, 'data.json');
const OFFLINE = process.argv.includes('--offline');
const USER = 'jsgilpin4';

// ------------------------------------------------------------------ content

const TERMINAL = [
  { cmd: 'whoami' },
  { out: [['hi', 'Joel Gilpin'], ['muted', ' · cybersecurity specialist · ethical hacker · AI security researcher']] },
  { cmd: 'cat profile.txt' },
  { out: [['key', 'msc      '], ['txt', 'Cybersecurity & Networks · Queensland University of Technology']] },
  { out: [['key', 'bsc      '], ['txt', 'Computer Science & Cybersecurity (Hons) · Webster University · GPA 3.8']] },
  { out: [['key', 'thesis   '], ['txt', "Quantum computing's impact on RSA encryption"]] },
  { cmd: 'nmap -sV --top-ports 4 joel' },
  { out: [['muted', 'PORT      STATE  SERVICE']] },
  { out: [['txt', '443/tcp   '], ['ok', 'open   '], ['txt', 'penetration-testing']] },
  { out: [['txt', '8443/tcp  '], ['ok', 'open   '], ['txt', 'ai-powered-security']] },
  { out: [['txt', '3389/tcp  '], ['ok', 'open   '], ['txt', 'malware-analysis']] },
  { out: [['txt', '1337/tcp  '], ['ok', 'open   '], ['txt', 'ctf-collaborations']] },
  { cmd: '', cursor: true },
];

const PROJECTS = [
  { id: 'malware', tag: 'ML · DETECTION', title: 'AI-Powered Malware Detection',
    desc: 'ML model that classifies benign vs. malicious files, with a React + Django dashboard for triage.',
    stack: ['Python', 'TensorFlow', 'React', 'Django'] },
  { id: 'chatbot', tag: 'LLM · RAG', title: 'Linux Security Chatbot',
    desc: 'Telegram bot built on Llama 3.1, LangChain and RAG that answers Linux and security questions.',
    stack: ['LangChain', 'ChromaDB', 'Llama 3.1'] },
  { id: 'honeypot', tag: 'DECEPTION · TELEMETRY', title: 'Honeypot + Live Dashboard',
    desc: 'Honeypot server that logs real attacks as they happen and plots them with D3.js.',
    stack: ['Python', 'React', 'D3.js'] },
  { id: 'sandbox', tag: 'DFIR · ISOLATION', title: 'Malware Analysis Sandbox',
    desc: 'Dockerised lab that detonates suspicious files in isolation, watched by Suricata IDS and YARA.',
    stack: ['Docker', 'Suricata', 'ELK', 'YARA'] },
  { id: 'cryptoguard', tag: 'WEB3 · AUDIT', title: 'CryptoGuard',
    desc: 'Blockchain security audit tool with automated smart-contract vulnerability detection.',
    stack: ['Python', 'Web3', 'Solidity'] },
  { id: 'scraper', tag: 'DATA · AUTOMATION', title: 'Stock Market Scraper',
    desc: 'Real-time financial data collection and analysis pipeline.',
    stack: ['Python', 'Scraping', 'Pandas'] },
];

const STACK = [
  { label: 'languages', items: [['Python', '#3776AB'], ['C++', '#00599C'], ['Bash', '#4EAA25'], ['PowerShell', '#5391FE']] },
  { label: 'offensive / defensive', items: [['Burp Suite', '#FF6633'], ['Wireshark', '#1679A7'], ['Nmap', '#4682B4'], ['Nessus', '#00B388'], ['Suricata', '#EF3B2D'], ['YARA', '#8B5CF6']] },
  { label: 'ai · frameworks · infra', items: [['TensorFlow', '#FF6F00'], ['LangChain', '#1C9C7C'], ['React', '#61DAFB'], ['Django', '#2BA977'], ['Docker', '#2496ED'], ['Linux', '#FCC624']] },
];

// ------------------------------------------------------------------ themes

const THEMES = {
  dark: { bg: '#0d1117', panel: '#161b22', border: '#30363d', txt: '#e6edf3', muted: '#8b949e',
          hi: '#58a6ff', ok: '#3fb950', key: '#d2a8ff', warn: '#d29922', bad: '#f85149', chip: '#21262d' },
  light: { bg: '#ffffff', panel: '#f6f8fa', border: '#d0d7de', txt: '#1f2328', muted: '#59636e',
           hi: '#0969da', ok: '#1a7f37', key: '#8250df', warn: '#9a6700', bad: '#cf222e', chip: '#eaeef2' },
};

const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const CW = 0.602; // monospace advance width, in em

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const textW = (s, size) => s.length * size * CW;

function svg(w, h, label, t, body, extraCss = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(label)}</title>` +
    `<style>text{font-family:${MONO};fill:${t.txt}}.m{fill:${t.muted}}${extraCss}</style>` +
    body + `</svg>\n`;
}

function wrap(s, max) {
  const lines = []; let cur = '';
  for (const w of s.split(' ')) {
    if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

// ------------------------------------------------------------------ terminal

function terminal(t) {
  const W = 1000, size = 15, lh = 25, top = 64, padX = 28;
  const H = top + TERMINAL.length * lh + 22;
  let body = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${t.bg}" stroke="${t.border}"/>` +
    `<path d="M0.5 38V10.5a10 10 0 0 1 10-10h${W - 21}a10 10 0 0 1 10 10V38z" fill="${t.panel}" stroke="${t.border}"/>` +
    ['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${22 + i * 20}" cy="19.5" r="6" fill="${c}"/>`).join('') +
    `<text x="${W / 2}" y="24" text-anchor="middle" font-size="13" class="m">joel@sec-lab: ~</text>`;
  TERMINAL.forEach((line, i) => {
    const y = top + i * lh;
    const delay = (0.25 + i * 0.22).toFixed(2);
    let spans;
    if ('cmd' in line) {
      spans = `<tspan fill="${t.ok}">joel@sec-lab</tspan><tspan class="m">:</tspan><tspan fill="${t.hi}">~</tspan><tspan class="m">$ </tspan>${esc(line.cmd)}`;
    } else {
      spans = line.out.map(([k, s]) => k === 'txt' ? `<tspan>${esc(s)}</tspan>` :
        k === 'muted' ? `<tspan class="m">${esc(s)}</tspan>` :
        `<tspan fill="${t[k]}"${k === 'hi' ? ' font-weight="700"' : ''}>${esc(s)}</tspan>`).join('');
    }
    body += `<text x="${padX}" y="${y}" font-size="${size}" xml:space="preserve" class="l" style="animation-delay:${delay}s">${spans}</text>`;
    if (line.cursor) {
      const cx = padX + textW('joel@sec-lab:~$ ', size);
      body += `<rect x="${cx}" y="${y - 14}" width="9" height="18" fill="${t.ok}" class="c l" style="animation-delay:${delay}s,${delay}s"/>`;
    }
  });
  const css = `.l{opacity:0;animation:in .01s forwards}.c{animation:in .01s forwards,blink 1.1s steps(1) infinite}` +
    `@keyframes in{to{opacity:1}}@keyframes blink{50%{opacity:0}}` +
    `@media (prefers-reduced-motion:reduce){.l{opacity:1;animation:none}}`;
  return svg(W, H, 'Terminal: whoami prints Joel Gilpin, cybersecurity specialist, ethical hacker and AI security researcher', t, body, css);
}

// ------------------------------------------------------------------ project tiles

function tile(p, t) {
  const W = 490, H = 200, pad = 24;
  let body = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${t.panel}" stroke="${t.border}"/>` +
    `<rect x="0.5" y="0.5" width="4" height="${H - 1}" rx="2" fill="${t.ok}"/>` +
    `<text x="${pad}" y="34" font-size="11" letter-spacing="1.5" fill="${t.ok}">[+] ${esc(p.tag)}</text>` +
    `<text x="${W - pad}" y="34" font-size="13" text-anchor="end" class="m">↗</text>` +
    `<text x="${pad}" y="66" font-size="19" font-weight="700">${esc(p.title)}</text>`;
  wrap(p.desc, 52).slice(0, 3).forEach((l, i) => {
    body += `<text x="${pad}" y="${96 + i * 20}" font-size="13.5" class="m">${esc(l)}</text>`;
  });
  let x = pad;
  for (const s of p.stack) {
    const w = textW(s, 12) + 20;
    body += `<rect x="${x}" y="${H - 44}" width="${w}" height="24" rx="12" fill="${t.chip}" stroke="${t.border}"/>` +
      `<text x="${x + w / 2}" y="${H - 28}" font-size="12" text-anchor="middle">${esc(s)}</text>`;
    x += w + 8;
  }
  return svg(W, H, `${p.title}: ${p.desc}`, t, body);
}

// ------------------------------------------------------------------ stack

function stack(t) {
  const W = 1000, rowH = 52, top = 22, labelW = 230;
  const H = top + STACK.length * rowH + 8;
  let body = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${t.panel}" stroke="${t.border}"/>`;
  STACK.forEach((row, i) => {
    const y = top + i * rowH;
    body += `<text x="24" y="${y + 21}" font-size="13" class="m">${esc('# ' + row.label)}</text>`;
    let x = labelW;
    for (const [name, color] of row.items) {
      const w = textW(name, 13) + 38;
      body += `<rect x="${x}" y="${y + 2}" width="${w}" height="30" rx="15" fill="${t.bg}" stroke="${t.border}"/>` +
        `<circle cx="${x + 16}" cy="${y + 17}" r="5" fill="${color}"/>` +
        `<text x="${x + 28}" y="${y + 21.5}" font-size="13">${esc(name)}</text>`;
      x += w + 10;
    }
  });
  const label = 'Tech stack: ' + STACK.map((r) => `${r.label}: ${r.items.map((i) => i[0]).join(', ')}`).join('. ');
  return svg(W, H, label, t, body);
}

// ------------------------------------------------------------------ weekly report

function report(d, t) {
  const W = 460, pad = 30;
  const rows = [
    ['commits pushed', d.commits],
    ['pull requests opened', d.prs],
    ['issues closed', d.issues],
    ['repos touched', d.reposTouched],
    ['public repos', d.publicRepos],
    ['stars earned (all time)', d.stars],
    ['top language', d.topLanguage || 'n/a'],
  ];
  const H = 545;
  let y = 46;
  let body = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${t.panel}" stroke="${t.border}"/>` +
    `<text x="${W / 2}" y="${y}" font-size="16" font-weight="700" text-anchor="middle" letter-spacing="2">WEEKLY SECURITY REPORT</text>`;
  y += 22;
  body += `<text x="${W / 2}" y="${y}" font-size="12" text-anchor="middle" class="m">${esc(`scan window ${d.from} → ${d.to}`)}</text>`;
  y += 18;
  body += `<line x1="${pad}" x2="${W - pad}" y1="${y}" y2="${y}" stroke="${t.border}" stroke-dasharray="4 4"/>`;
  y += 30;
  const leader = (label, value, color) => {
    const v = String(value);
    const dots = Math.max(2, Math.floor((W - 2 * pad) / (13 * CW)) - label.length - v.length - 2);
    return `<text x="${pad}" y="${y}" font-size="13" xml:space="preserve" textLength="${W - 2 * pad}" lengthAdjust="spacing">${esc(label)} <tspan class="m">${'.'.repeat(dots)}</tspan> <tspan font-weight="700"${color ? ` fill="${color}"` : ''}>${esc(v)}</tspan></text>`;
  };
  for (const [label, value] of rows) { body += leader(label, value); y += 26; }
  y += 4;
  body += `<line x1="${pad}" x2="${W - pad}" y1="${y}" y2="${y}" stroke="${t.border}" stroke-dasharray="4 4"/>`;
  y += 28;
  body += `<text x="${pad}" y="${y}" font-size="11" letter-spacing="1.5" class="m">FINDINGS</text>`; y += 26;
  body += leader('critical vulns shipped', '0', t.ok); y += 26;
  body += leader('coffee-to-commit ratio', 'stable', t.warn); y += 22;
  // commits per day
  const max = Math.max(1, ...d.perDay.map((p) => p.n));
  const chartTop = y + 10, chartH = 60, slot = (W - 2 * pad) / 7, bw = slot - 14;
  d.perDay.forEach((p, i) => {
    const h = Math.max(2, (p.n / max) * chartH);
    const x = pad + i * slot + 7;
    body += `<rect x="${x}" y="${chartTop + chartH - h}" width="${bw}" height="${h}" rx="3" fill="${p.n ? t.ok : t.border}"/>` +
      `<text x="${x + bw / 2}" y="${chartTop + chartH + 16}" font-size="11" text-anchor="middle" class="m">${p.day}</text>`;
  });
  body += `<text x="${W / 2}" y="${H - 18}" font-size="11" text-anchor="middle" class="m">${esc(`status: ALL CLEAR · generated ${d.generated}`)}</text>`;
  return svg(W, H, `This week on GitHub as a security report: ${d.commits} commits, ${d.prs} pull requests, ${d.issues} issues closed.`, t, body);
}

// ------------------------------------------------------------------ data

function token() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try { return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
}

async function api(p, tok) {
  const res = await fetch(`https://api.github.com${p}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'profile-readme-generator', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
  });
  if (!res.ok) throw new Error(`${p}: HTTP ${res.status}`);
  return res.json();
}

const isoDay = (d) => d.toISOString().slice(0, 10);

async function fetchData() {
  const tok = token();
  const now = new Date();
  const start = new Date(now); start.setUTCDate(start.getUTCDate() - 6); start.setUTCHours(0, 0, 0, 0);
  const since = isoDay(start);
  const q = (s) => encodeURIComponent(s);

  const commits = await api(`/search/commits?q=${q(`author:${USER} author-date:>=${since}`)}&per_page=100`, tok);
  const prs = await api(`/search/issues?q=${q(`author:${USER} type:pr created:>=${since}`)}&per_page=1`, tok);
  const issues = await api(`/search/issues?q=${q(`involves:${USER} type:issue closed:>=${since}`)}&per_page=1`, tok);
  const repos = await api(`/users/${USER}/repos?per_page=100&type=owner`, tok);

  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setUTCDate(start.getUTCDate() + i);
    perDay.push({ date: isoDay(d), day: d.toUTCString().slice(0, 3), n: 0 });
  }
  for (const c of commits.items) {
    const day = (c.commit.author.date || '').slice(0, 10);
    const slot = perDay.find((p) => p.date === day);
    if (slot) slot.n++;
  }
  const langs = {};
  for (const r of repos) if (!r.fork && r.language) langs[r.language] = (langs[r.language] || 0) + 1;
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  return {
    commits: commits.total_count,
    prs: prs.total_count,
    issues: issues.total_count,
    reposTouched: new Set(commits.items.map((c) => c.repository.full_name)).size,
    publicRepos: repos.filter((r) => !r.fork).length,
    stars: repos.reduce((s, r) => s + (r.fork ? 0 : r.stargazers_count), 0),
    topLanguage: Object.entries(langs).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
    perDay: perDay.map(({ day, n }) => ({ day, n })),
    from: fmt(start),
    to: fmt(now),
    generated: isoDay(now),
  };
}

// ------------------------------------------------------------------ main

fs.mkdirSync(ASSETS, { recursive: true });
let data = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : null;
if (!OFFLINE) {
  try { data = await fetchData(); fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n'); console.log('[profile] fetched live data'); }
  catch (e) { console.warn('[profile] fetch failed, keeping cached data:', e.message); }
}
if (!data) { console.error('[profile] no data available'); process.exit(1); }

const out = {};
for (const [name, t] of Object.entries(THEMES)) {
  out[`terminal-${name}.svg`] = terminal(t);
  out[`stack-${name}.svg`] = stack(t);
  out[`report-${name}.svg`] = report(data, t);
  for (const p of PROJECTS) out[`tile-${p.id}-${name}.svg`] = tile(p, t);
}
for (const [f, s] of Object.entries(out)) fs.writeFileSync(path.join(ASSETS, f), s);
console.log(`[profile] wrote ${Object.keys(out).length} SVGs`);
