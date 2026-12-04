#!/usr/bin/env node
/**
 * Read-only package size analyzer for runtime/ and backend artifacts.
 *
 * Design rules:
 * - Uses only Node.js built-in modules.
 * - Never writes, deletes, or modifies any file.
 * - Uses lstatSync and skips symbolic links / Windows junctions to prevent
 *   cycles and double-counting.
 * - Reports logical file sizes (stat.size in bytes), plus both decimal MB
 *   (10^6) and binary MiB (2^20).
 *
 * Usage:
 *   node docs/gemini/report-package-size.mjs [--json] [--top 20] [--root <repoRoot>]
 */

import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
let jsonMode = false;
let topN = 20;
let customRoot = null;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--json') jsonMode = true;
  else if (arg === '--top' && args[i + 1]) topN = Math.max(1, Number.parseInt(args[++i], 10) || 20);
  else if (arg === '--root' && args[i + 1]) customRoot = resolve(args[++i]);
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = customRoot ?? resolve(scriptDir, '../..');
const runtimeDir = join(repoRoot, 'runtime');

function toPosix(p) {
  return p.split(sep).join('/');
}

function fmtSize(bytes) {
  const mib = bytes / (1024 * 1024);
  const mb = bytes / 1_000_000;
  return `${mib.toFixed(2)} MiB (${mb.toFixed(2)} MB)`;
}

function scanPath(targetPath) {
  const stats = {
    exists: existsSync(targetPath),
    bytes: 0,
    files: 0,
    dirs: 0,
    symlinksSkipped: 0,
    brokenSymlinksSkipped: 0,
    errors: [],
    largestFiles: [],
    categories: {
      sourceMaps: { bytes: 0, files: 0 },
      typeDefs: { bytes: 0, files: 0 },
      staticLibs: { bytes: 0, files: 0 },
      sharedLibs: { bytes: 0, files: 0 },
      nativeAddons: { bytes: 0, files: 0 },
      fonts: { bytes: 0, files: 0 },
      sqlFiles: { bytes: 0, files: 0 },
      luaScripts: { bytes: 0, files: 0 },
      markdownDocs: { bytes: 0, files: 0 },
      testFiles: { bytes: 0, files: 0 },
      typeScriptSources: { bytes: 0, files: 0 },
    },
  };

  let rootStat;
  try {
    rootStat = lstatSync(targetPath);
    stats.exists = true;
  } catch {
    stats.exists = false;
    return stats;
  }

  function recordFile(filePath, size) {
    stats.bytes += size;
    stats.files += 1;

    const rel = toPosix(relative(repoRoot, filePath));
    stats.largestFiles.push({ path: rel, bytes: size });
    if (stats.largestFiles.length > topN * 3) {
      stats.largestFiles.sort((a, b) => b.bytes - a.bytes);
      stats.largestFiles.length = topN;
    }

    const lower = rel.toLowerCase();
    const c = stats.categories;
    if (lower.endsWith('.map')) {
      c.sourceMaps.bytes += size;
      c.sourceMaps.files += 1;
    } else if (lower.endsWith('.d.ts') || lower.endsWith('.d.mts') || lower.endsWith('.d.cts') || lower.endsWith('.tsbuildinfo')) {
      c.typeDefs.bytes += size;
      c.typeDefs.files += 1;
    } else if (lower.endsWith('.a')) {
      c.staticLibs.bytes += size;
      c.staticLibs.files += 1;
    } else if (/\.so(\.\d+)*$/.test(lower)) {
      c.sharedLibs.bytes += size;
      c.sharedLibs.files += 1;
    } else if (lower.endsWith('.node')) {
      c.nativeAddons.bytes += size;
      c.nativeAddons.files += 1;
    } else if (/\.(woff2?|ttf|otf|eot)$/.test(lower)) {
      c.fonts.bytes += size;
      c.fonts.files += 1;
    } else if (lower.endsWith('.sql')) {
      c.sqlFiles.bytes += size;
      c.sqlFiles.files += 1;
    } else if (lower.endsWith('.lua')) {
      c.luaScripts.bytes += size;
      c.luaScripts.files += 1;
    } else if (/\.(md|mdx)$/.test(lower)) {
      c.markdownDocs.bytes += size;
      c.markdownDocs.files += 1;
    } else if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(lower) || /\/(__tests__|__mocks__|test|tests)\//.test(lower)) {
      c.testFiles.bytes += size;
      c.testFiles.files += 1;
    } else if (/\.(ts|tsx|mts|cts)$/.test(lower)) {
      c.typeScriptSources.bytes += size;
      c.typeScriptSources.files += 1;
    }
  }

  function walk(current) {
    let st;
    try {
      st = lstatSync(current);
    } catch (err) {
      stats.errors.push({ path: toPosix(relative(repoRoot, current)), error: err.message });
      return;
    }

    if (st.isSymbolicLink()) {
      stats.symlinksSkipped += 1;
      if (!existsSync(current)) stats.brokenSymlinksSkipped += 1;
      return;
    }

    if (st.isFile()) {
      recordFile(current, st.size);
      return;
    }

    if (st.isDirectory()) {
      stats.dirs += 1;
      let entries;
      try {
        entries = readdirSync(current, { withFileTypes: true });
      } catch (err) {
        stats.errors.push({ path: toPosix(relative(repoRoot, current)), error: err.message });
        return;
      }
      for (const entry of entries) {
        const next = join(current, entry.name);
        if (entry.isSymbolicLink()) {
          stats.symlinksSkipped += 1;
          if (!existsSync(next)) stats.brokenSymlinksSkipped += 1;
          continue;
        }
        walk(next);
      }
    }
  }

  if (rootStat.isSymbolicLink()) {
    stats.symlinksSkipped += 1;
    if (!existsSync(targetPath)) stats.brokenSymlinksSkipped += 1;
  } else {
    walk(targetPath);
  }

  stats.largestFiles.sort((a, b) => b.bytes - a.bytes);
  stats.largestFiles.length = Math.min(stats.largestFiles.length, topN);
  return stats;
}

function listImmediateChildren(dirPath) {
  if (!existsSync(dirPath)) return [];
  const results = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name);
    const st = lstatSync(full);
    if (st.isSymbolicLink()) {
      results.push({
        name: entry.name,
        path: toPosix(relative(repoRoot, full)),
        type: 'symlink',
        bytes: 0,
        files: 0,
      });
      continue;
    }
    const scanned = scanPath(full);
    results.push({
      name: entry.name,
      path: toPosix(relative(repoRoot, full)),
      type: st.isDirectory() ? 'dir' : 'file',
      bytes: scanned.bytes,
      files: scanned.files,
      symlinksSkipped: scanned.symlinksSkipped,
    });
  }
  results.sort((a, b) => b.bytes - a.bytes);
  return results;
}

// Check materialized pg-symlinks duplicates if present
function checkPgSymlinks() {
  const pgDir = join(runtimeDir, 'postgres');
  const mapFile = join(pgDir, 'pg-symlinks.json');
  if (!existsSync(mapFile)) return null;
  const links = JSON.parse(readFileSync(mapFile, 'utf8'));
  let duplicateBytes = 0;
  let duplicateFiles = 0;
  for (const { target } of links) {
    const p = resolve(pgDir, target.replace(/^native\//, ''));
    if (existsSync(p)) {
      const st = lstatSync(p);
      if (st.isFile() && !st.isSymbolicLink()) {
        duplicateBytes += st.size;
        duplicateFiles += 1;
      }
    }
  }
  return { entries: links.length, materializedFiles: duplicateFiles, duplicateBytes };
}

const runtimeAll = scanPath(runtimeDir);
const runtimeEntries = listImmediateChildren(runtimeDir);

const norishEntries = listImmediateChildren(join(runtimeDir, 'norish'));
const nextEntries = listImmediateChildren(join(runtimeDir, 'norish/apps/web/.next'));
const bunStoreTop = listImmediateChildren(join(runtimeDir, 'norish/node_modules/.bun')).slice(0, topN);
const postgresEntries = listImmediateChildren(join(runtimeDir, 'postgres'));
const valkeyEntries = listImmediateChildren(join(runtimeDir, 'valkey'));
const valkeyBinEntries = listImmediateChildren(join(runtimeDir, 'valkey/bin'));

// Keep this inventory aligned with acde.config.jsonc backend.files. --root can
// point at an installed package's backend directory; never measure user data.
const configuredBackendFiles = ['runtime/norish', 'runtime/postgres', 'runtime/valkey',
  'runtime/python', 'runtime/obscura', 'runtime/media', 'runtime/notices',
  'runtime/import-services.json', 'runtime/target.json'];
const configuredBackendStats = configuredBackendFiles.map((rel) => {
  const scanned = scanPath(join(repoRoot, rel));
  return { path: rel, exists: scanned.exists, bytes: scanned.bytes, files: scanned.files, symlinksSkipped: scanned.symlinksSkipped };
});
const configuredBackendTotalBytes = configuredBackendStats.reduce((sum, item) => sum + item.bytes, 0);

const acdeDir = scanPath(join(repoRoot, '.acde'));

const report = {
  generatedAt: new Date().toISOString(),
  repoRoot: toPosix(repoRoot),
  measurementMethod: 'Logical file size (lstatSync().size); symbolic links and Windows junctions are not followed.',
  configuredBackendFiles: {
    items: configuredBackendStats,
    totalBytes: configuredBackendTotalBytes,
  },
  runtimeTotal: {
    bytes: runtimeAll.bytes,
    files: runtimeAll.files,
    dirs: runtimeAll.dirs,
    symlinksSkipped: runtimeAll.symlinksSkipped,
    brokenSymlinksSkipped: runtimeAll.brokenSymlinksSkipped,
    entries: runtimeEntries,
    categories: runtimeAll.categories,
    largestFiles: runtimeAll.largestFiles,
  },
  norishBreakdown: {
    entries: norishEntries,
    nextEntries,
    topBunPackages: bunStoreTop,
  },
  postgresBreakdown: {
    entries: postgresEntries,
    materializedSymlinks: checkPgSymlinks(),
  },
  valkeyBreakdown: {
    entries: valkeyEntries,
    binEntries: valkeyBinEntries,
  },
  acdeBuildDir: acdeDir.exists ? { bytes: acdeDir.bytes, files: acdeDir.files } : null,
};

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

console.log('=== Norish Dopame Runtime Size Report (Read-Only) ===');
console.log(`Repo Root : ${report.repoRoot}`);
console.log(`Method    : ${report.measurementMethod}`);
console.log('');
console.log('--- acde.config.jsonc backend.files ---');
for (const item of configuredBackendStats) {
  console.log(`  ${item.path.padEnd(22)} ${fmtSize(item.bytes).padEnd(28)} (${item.files} files, ${item.symlinksSkipped} links skipped)`);
}
console.log(`  ${'TOTAL backend.files'.padEnd(22)} ${fmtSize(configuredBackendTotalBytes)}`);
console.log('');
console.log('--- runtime/ Total (including any non-configured entries) ---');
console.log(`  Total: ${fmtSize(runtimeAll.bytes)} | ${runtimeAll.files} files | ${runtimeAll.dirs} dirs | ${runtimeAll.symlinksSkipped} symlinks skipped (${runtimeAll.brokenSymlinksSkipped} broken)`);
for (const e of runtimeEntries) {
  console.log(`  ${e.path.padEnd(28)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
console.log('');
console.log('--- runtime/norish Breakdown ---');
for (const e of norishEntries) {
  console.log(`  ${e.path.padEnd(36)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
console.log('--- runtime/norish/apps/web/.next Breakdown ---');
for (const e of nextEntries) {
  console.log(`  ${e.name.padEnd(36)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
console.log(`--- Top ${topN} Packages in runtime/norish/node_modules/.bun ---`);
for (const e of bunStoreTop) {
  console.log(`  ${e.name.padEnd(46)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
console.log('');
console.log('--- runtime/postgres Breakdown ---');
for (const e of postgresEntries) {
  console.log(`  ${e.path.padEnd(42)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
if (report.postgresBreakdown.materializedSymlinks) {
  const m = report.postgresBreakdown.materializedSymlinks;
  console.log(`  Materialized pg-symlinks.json copies: ${m.materializedFiles}/${m.entries} entries, ${fmtSize(m.duplicateBytes)}`);
}
console.log('');
console.log('--- runtime/valkey Breakdown ---');
for (const e of valkeyEntries) {
  console.log(`  ${e.path.padEnd(36)} ${fmtSize(e.bytes).padEnd(28)} (${e.files} files)`);
}
console.log('--- runtime/valkey/bin ---');
for (const e of valkeyBinEntries) {
  console.log(`  ${e.name.padEnd(36)} ${fmtSize(e.bytes)}`);
}
console.log('');
console.log('--- Category Scan across runtime/ ---');
for (const [k, v] of Object.entries(runtimeAll.categories)) {
  console.log(`  ${k.padEnd(20)} ${fmtSize(v.bytes).padEnd(28)} (${v.files} files)`);
}
console.log('');
console.log(`--- Top ${topN} Largest Files in runtime/ ---`);
for (const f of runtimeAll.largestFiles) {
  console.log(`  ${fmtSize(f.bytes).padEnd(28)} ${f.path}`);
}
if (report.acdeBuildDir) {
  console.log('');
  console.log(`--- .acde/ ---`);
  console.log(`  .acde: ${fmtSize(report.acdeBuildDir.bytes)} (${report.acdeBuildDir.files} files)`);
}
