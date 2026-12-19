#!/usr/bin/env node
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../../..');

const SUITES = {
  'feature-map': ['feature-map'],
  'e2e-fast': ['e2e-fast'],
  'e2e-standard': ['e2e-standard'],
  'cdn-three': ['cdn-three'],
  pr: ['feature-map', 'e2e-fast'],
  nightly: ['feature-map', 'e2e-standard', 'cdn-three'],
  all: ['feature-map', 'e2e-fast', 'e2e-standard', 'cdn-three'],
};

const CHECKS = [
  {
    id: 'feature-map-lint',
    suites: ['feature-map'],
    kind: 'shell',
    command: ['sh', 'check-map.sh'],
    timeoutMs: 30_000,
    description: 'Lint feature map H2 contract, markers, and README links',
    features: ['feature-map'],
  },
  {
    id: 'doctor',
    suites: ['feature-map', 'e2e-fast', 'e2e-standard', 'cdn-three'],
    kind: 'gl',
    glArgs: ['doctor'],
    timeoutMs: 45_000,
    description: 'Confirm index.html, git revision, and Playwright Chromium launch',
    features: ['harness'],
  },
  {
    id: 'smoke',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['smoke'],
    timeoutMs: 45_000,
    description: 'Load fresh game, capture HUD snapshot and screenshot',
    features: ['smoke'],
  },
  {
    id: 'crank-and-buy',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/crank-and-buy.mjs'],
    timeoutMs: 120_000,
    description: 'Hold-to-crank to $15, buy dynamo, save and reload persistence',
    features: ['crank-and-buy'],
  },
  {
    id: 'save-and-transfer',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/save-and-transfer.mjs'],
    timeoutMs: 120_000,
    description: 'Export/import GLS2 codes, reject bad/tampered saves, wipe and restore',
    features: ['save-and-transfer'],
  },
  {
    id: 'planet-economy',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/planet-economy.mjs', '--fast-clock'],
    timeoutMs: 120_000,
    description: 'Tutorial, tariff/telemetry, grid tuning, R&D tree, contracts, and crises',
    features: ['tutorial', 'econ-tariff-telemetry', 'econ-grid-tuning', 'econ-rd-tree', 'econ-contracts', 'econ-crises'],
  },
  {
    id: 'policy-market-ladder',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/policy-market-ladder.mjs', '--fast-clock'],
    timeoutMs: 120_000,
    description: 'Council governance, acts, decrees, stock exchange, Colony Ark, and colony perks',
    features: ['policy-governance', 'policy-acts', 'policy-decrees', 'market-exchange', 'ladder-prestige', 'ladder-colony-perks'],
  },
  {
    id: 'space-empire',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/space-empire.mjs', '--fast-clock'],
    timeoutMs: 120_000,
    description: 'Relay split, orbital stations, space doctrine, sister worlds, and swarm combat',
    features: ['space-sector', 'policy-space-doctrine', 'space-colonies', 'space-swarm-combat'],
  },
  {
    id: 'views-and-shell',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/views-and-shell.mjs'],
    timeoutMs: 120_000,
    description: 'Console tabs, 2D/3D renderers (offline shim), shortcuts/watch, settings, challenges, offline modal',
    features: ['console-tabs', 'views-and-renderers', 'system-shortcuts-watch-mode', 'system-settings', 'system-challenges', 'system-offline-earnings'],
  },
  {
    id: 'mobile-layout',
    suites: ['feature-map'],
    kind: 'gl',
    glArgs: ['run', 'recipes/mobile-layout.mjs', '--mobile'],
    timeoutMs: 120_000,
    description: 'Portrait split/gauges/log/tap crank and landscape layout on iPhone 13 emulation',
    features: ['system-mobile-layout'],
  },
  {
    id: 'win-playthrough-fast',
    suites: ['e2e-fast'],
    kind: 'gl',
    glArgs: ['run', 'recipes/win-playthrough.mjs', '--fast-clock'],
    env: { WIN_PROFILE: 'fast' },
    timeoutMs: 240_000,
    description: 'No-cheat fresh save to Type-II completion / Ascension (fast profile)',
    features: ['win-playthrough', 'space-wonders', 'space-victory'],
  },
  {
    id: 'win-playthrough-standard',
    suites: ['e2e-standard'],
    kind: 'gl',
    glArgs: ['run', 'recipes/win-playthrough.mjs', '--fast-clock'],
    env: { WIN_PROFILE: 'standard' },
    timeoutMs: 420_000,
    description: 'No-cheat fresh save to Type-II completion / Ascension (standard profile)',
    features: ['win-playthrough', 'space-wonders', 'space-victory'],
  },
  {
    id: 'views-and-shell-cdn',
    suites: ['cdn-three'],
    kind: 'gl',
    glArgs: ['run', 'recipes/views-and-shell.mjs', '--cdn-three'],
    timeoutMs: 150_000,
    description: 'Views and shell recipe against real CDN Three.js r170',
    features: ['views-and-renderers', 'console-tabs', 'system-settings', 'system-offline-earnings'],
  },
];

const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(name);
const getOpt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

function gitRev() {
  try { return execSync('git rev-parse --short HEAD', { cwd: REPO }).toString().trim(); } catch { return 'unknown'; }
}

if (hasFlag('--list')) {
  for (const c of CHECKS) {
    console.log(`${c.id.padEnd(26)} [${c.suites.join(', ')}] — ${c.description}`);
  }
  process.exit(0);
}

const suiteName = getOpt('--suite') || 'feature-map';
const onlyRaw = getOpt('--only');

let selected;
if (onlyRaw) {
  const ids = onlyRaw.split(',').map((s) => s.trim()).filter(Boolean);
  const byId = new Map(CHECKS.map((c) => [c.id, c]));
  const unknown = ids.filter((id) => !byId.has(id));
  if (unknown.length) {
    console.error(`Unknown check id(s): ${unknown.join(', ')}`);
    process.exit(2);
  }
  selected = [...new Set(ids)].map((id) => byId.get(id));
} else {
  const targetSuites = SUITES[suiteName];
  if (!targetSuites) {
    console.error(`Unknown --suite "${suiteName}". Valid suites: ${Object.keys(SUITES).join(', ')}`);
    process.exit(2);
  }
  const seen = new Set();
  selected = CHECKS.filter((c) => {
    if (!c.suites.some((s) => targetSuites.includes(s)) || seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outRoot = resolve(getOpt('--out') || join(REPO, '.verify-artifacts', `ci-${stamp}`));
mkdirSync(outRoot, { recursive: true });
const summaryDest = getOpt('--summary') || process.env.GITHUB_STEP_SUMMARY || null;

const rev = gitRev();
const startedAt = new Date().toISOString();
const suiteWall0 = performance.now();

function buildInvocation(check, checkDir) {
  if (check.kind === 'shell') {
    return { cmd: check.command[0], args: check.command.slice(1) };
  }
  const glArgs = [...check.glArgs];
  if (glArgs[0] === 'smoke' || glArgs[0] === 'run') {
    glArgs.push('--fail-on-errors', '--out', checkDir);
  }
  return { cmd: process.execPath, args: ['gl.mjs', ...glArgs] };
}

function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  try { return JSON.parse(readFileSync(filePath, 'utf8')); } catch { return null; }
}

const results = [];
for (const check of selected) {
  const checkDir = join(outRoot, check.id);
  mkdirSync(checkDir, { recursive: true });
  const { cmd, args } = buildInvocation(check, checkDir);
  console.log(`\n=== [${check.id}] ${cmd} ${args.join(' ')} ===`);
  const t0 = performance.now();
  const proc = spawnSync(cmd, args, {
    cwd: HERE,
    env: { ...process.env, ...(check.env || {}) },
    timeout: check.timeoutMs,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const durationSec = Math.round(((performance.now() - t0) / 1000) * 10) / 10;
  const stdout = proc.stdout || '';
  const stderr = proc.stderr || '';
  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);
  writeFileSync(join(checkDir, 'runner.log'), `${stdout}${stderr ? `\n--- stderr ---\n${stderr}` : ''}`);

  const errorsArr = readJsonIfExists(join(checkDir, 'errors.json'));
  const pageErrors = Array.isArray(errorsArr) ? errorsArr.length : null;
  const splits = readJsonIfExists(join(checkDir, 'splits.json'));
  const timedOut = proc.error?.code === 'ETIMEDOUT';
  const exitCode = proc.status ?? (timedOut ? 124 : 1);
  const ok = exitCode === 0 && !timedOut && (pageErrors === null || pageErrors === 0);

  results.push({
    id: check.id,
    ok,
    exitCode,
    timedOut,
    durationSec,
    pageErrors,
    features: check.features,
    outDir: checkDir,
    splits,
  });
  console.log(`--- [${check.id}] ${ok ? 'PASS' : 'FAIL'} (${durationSec}s, exit=${exitCode}${pageErrors !== null ? `, errors=${pageErrors}` : ''}) ---`);
}

const totalDurationSec = Math.round(((performance.now() - suiteWall0) / 1000) * 10) / 10;
const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;

const report = {
  rev,
  suite: onlyRaw ? `only:${onlyRaw}` : suiteName,
  startedAt,
  durationSec: totalDurationSec,
  passed,
  failed,
  checks: results,
};
writeFileSync(join(outRoot, 'report.json'), JSON.stringify(report, null, 2) + '\n');

function renderMarkdown() {
  const lines = [
    `## Gridlight Verification (${report.suite} @ \`${rev}\`)`,
    '',
    `Passed **${passed} / ${results.length}** checks in **${totalDurationSec}s**.`,
    '',
    '| Check | Status | Wall Time | Page Errors | Features Covered |',
    '| --- | --- | ---: | ---: | --- |',
  ];
  for (const r of results) {
    const status = r.ok ? 'PASS' : (r.timedOut ? 'FAIL (timeout)' : `FAIL (exit ${r.exitCode})`);
    const errCol = r.pageErrors === null ? '—' : String(r.pageErrors);
    lines.push(`| \`${r.id}\` | ${status} | ${r.durationSec.toFixed(1)}s | ${errCol} | ${r.features.map((f) => `\`${f}\``).join(', ')} |`);
  }

  const splitRuns = results.filter((r) => r.splits && r.splits.splits);
  if (splitRuns.length) {
    lines.push('', '### Speedrun Splits', '');
    for (const r of splitRuns) {
      const sp = r.splits;
      lines.push(`#### \`${r.id}\` (profile: \`${sp.profile}\`, total: **${sp.gameSec}s** game / **${sp.wallSec}s** wall)`, '');
      lines.push('| Split | Game Time (s) |', '| --- | ---: |');
      for (const [name, t] of Object.entries(sp.splits)) {
        lines.push(`| ${name} | ${t} |`);
      }
      lines.push('');
    }
  }
  return lines.join('\n') + '\n';
}

const md = renderMarkdown();
writeFileSync(join(outRoot, 'summary.md'), md);
if (summaryDest) {
  mkdirSync(dirname(resolve(summaryDest)), { recursive: true });
  appendFileSync(resolve(summaryDest), md);
}

console.log(`\nReport: ${join(outRoot, 'report.json')}`);
console.log(`Summary: ${join(outRoot, 'summary.md')}`);
console.log(`SUITE ${failed === 0 ? 'PASS' : 'FAIL'}: ${passed}/${results.length} passed in ${totalDurationSec}s`);
process.exit(failed === 0 ? 0 : 1);
