import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtime = join(root, 'runtime');
const output = join(runtime, 'notices');
mkdirSync(output, { recursive: true });
const portable = path => relative(runtime, path).replaceAll('\\', '/');
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const nativeSources = JSON.parse(readFileSync(join(root, 'third_party/native-licenses.json'), 'utf8'));
mkdirSync(join(output, 'native'), { recursive: true });
for (const row of nativeSources.licenses) {
  const file = join(root, 'third_party/licenses', row.file);
  if (digest(file) !== row.sha256) throw new Error('Native license hash mismatch: ' + row.file);
  copyFileSync(file, join(output, 'native', row.file));
}
const npm = new Map();
function inspectPackage(directory) {
  const file = join(directory, 'package.json');
  if (!existsSync(file)) return;
  const metadata = JSON.parse(readFileSync(file, 'utf8'));
  if (!metadata.name || !metadata.version) return;
  const key = `${metadata.name}@${metadata.version}`;
  if (npm.has(key)) return;
  const licenseFiles = readdirSync(directory, { withFileTypes: true })
    .filter(row => row.isFile() && /^(?:licen[cs]e|copying|notice|copyright)(?:[._-]|$)/i.test(row.name))
    .map(row => ({ path: portable(join(directory, row.name)), sha256: digest(join(directory, row.name)) }));
  npm.set(key, {
    name: metadata.name, version: metadata.version, license: metadata.license ?? metadata.licenses ?? null,
    repository: metadata.repository ?? null, manifest: portable(file), licenseFiles,
  });
}
const store = join(runtime, 'norish/node_modules/.bun');
for (const row of readdirSync(store, { withFileTypes: true })) {
  if (!row.isDirectory()) continue;
  const modules = join(store, row.name, 'node_modules');
  if (!existsSync(modules)) continue;
  for (const child of readdirSync(modules, { withFileTypes: true })) {
    if (!child.isDirectory()) continue;
    const directory = join(modules, child.name);
    if (child.name.startsWith('@')) {
      for (const scoped of readdirSync(directory, { withFileTypes: true })) {
        if (scoped.isDirectory()) inspectPackage(join(directory, scoped.name));
      }
    } else inspectPackage(directory);
  }
}
const pythonRoot = join(runtime, 'python');
// file: overrides may be linked straight to vendor instead of copied into .bun.
// Inventory their own identities and the full project license they carry as well.
const localRuntimeAdapters = [];
const vendor = join(runtime, 'norish/vendor');
if (existsSync(vendor)) {
  for (const row of readdirSync(vendor, { withFileTypes: true })) {
    if (!row.isDirectory()) continue;
    const directory = join(vendor, row.name);
    inspectPackage(directory);
    const metadata = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    localRuntimeAdapters.push({ name: metadata.name, version: metadata.version,
      license: metadata.license, source: `src/runtime-packages/${row.name}`,
      note: 'Independent Norish Dopame implementation; not the original npm release.' });
  }
}
const pythonSource = String.raw`
import importlib.metadata as metadata, json, pathlib
root = pathlib.Path(__import__('sys').prefix)
rows = []
for distribution in metadata.distributions():
    information = distribution.metadata
    licenses = []
    for name in distribution.files or []:
        if any('license' in part.lower() or 'licence' in part.lower() or part.lower().startswith(('copying', 'notice', 'copyright')) for part in name.parts):
            path = pathlib.Path(distribution.locate_file(name))
            if path.is_file():
                try: licenses.append(str(path.relative_to(root.parent)).replace('\\', '/'))
                except ValueError: pass
    rows.append({'name': information['Name'], 'version': distribution.version,
                 'license': information.get('License-Expression') or information.get('License'),
                 'licenseClassifiers': [item for item in information.get_all('Classifier', []) if item.startswith('License ::')],
                 'licenseFiles': sorted(licenses)})
print(json.dumps(sorted(rows, key=lambda item: item['name'].lower())))
`;
const python = JSON.parse(execFileSync(join(pythonRoot, 'bin/python3.15'), ['-B', '-c', pythonSource], {
  encoding: 'utf8', env: { ...process.env, PYTHONHOME: pythonRoot, PYTHONNOUSERSITE: '1' },
}));
for (const row of python) {
  if (row.name.toLowerCase() === 'jstyleson' && row.licenseFiles.length === 0) {
    row.licenseFiles.push('notices/native/jstyleson-LICENSE.txt');
  }
}
// Debian's copyright references this common-license text; carry it into the private package.
copyFileSync(join(runtime, 'obscura/LICENSE'), join(runtime, 'valkey/share/LICENSE-Apache-2.0.txt'));
copyFileSync(join(runtime, 'obscura/LICENSE'), join(runtime, 'postgres/LICENSE-Apache-2.0.txt'));
copyFileSync(join(root, 'LICENSE'), join(output, 'LICENSE-Norish'));
const supplementSources = JSON.parse(readFileSync(join(root, 'third_party/npm-license-supplements.json'), 'utf8'));
copyFileSync(join(root, 'third_party/sharp-libvips-sources.json'), join(output, 'sharp-libvips-sources.json'));
const appliedSupplements = [];
mkdirSync(join(output, 'npm'), { recursive: true });
for (const row of supplementSources.supplements) {
  const item = npm.get(`${row.name}@${row.version}`);
  if (!item || item.licenseFiles.length || !row.files?.length) continue;
  if (item.license !== row.declaredLicense) throw new Error('Supplement license declaration changed: ' + row.name);
  for (const source of row.files) {
    if (basename(source.file) !== source.file) throw new Error('Invalid supplementary license filename');
    const file = join(root, 'third_party/licenses/npm', source.file);
    if (digest(file) !== source.sha256) throw new Error('Supplementary license hash mismatch: ' + source.file);
    copyFileSync(file, join(output, 'npm', source.file));
    item.licenseFiles.push({ path: `notices/npm/${source.file}`, sha256: source.sha256 });
  }
  // Publisher notices which reference Apache 2.0 must travel with its full text.
  if (item.license === 'Apache-2.0') {
    const path = 'valkey/share/LICENSE-Apache-2.0.txt';
    item.licenseFiles.push({ path, sha256: digest(join(runtime, path)) });
  }
  appliedSupplements.push(row);
}
const nativeFiles = ['postgres/COPYRIGHT', 'postgres/LICENSE-embedded-postgres.md',
  'postgres/LICENSE-Apache-2.0.txt', 'valkey/share/LICENSE', 'valkey/share/OpenSSL-COPYRIGHT',
  'valkey/share/LICENSE-Apache-2.0.txt', 'python/lib/python3.15/LICENSE.txt', 'obscura/LICENSE',
  'media/LICENSE-GPL-3.0.txt', 'media/README-ffmpeg.txt', 'notices/sharp-libvips-sources.json'];
const result = {
  upstream: '0f147fe5cff3b49b763a602da36fcc0d935387e0',
  nativeComponents: nativeSources.components.map(row => ({ ...row,
    licenseFile: `notices/native/${row.licenseFile}`,
    binaries: row.binaries.map(path => ({ path, sha256: digest(join(runtime, path)) })),
  })),
  nativeLicenseSources: nativeSources.licenses,
  nativeLicenseFiles: nativeFiles.map(path => ({ path, sha256: digest(join(runtime, path)) })),
  npm: [...npm.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version)), python,
  npmLicenseSupplements: appliedSupplements,
  localRuntimeAdapters,
  npmUnresolvedLicenseTexts: [...npm.values()].filter(item => !item.licenseFiles.length).map(item => ({
    name: item.name, version: item.version,
    reason: supplementSources.supplements.find(row => row.name === item.name && row.version === item.version)?.reason || 'No original license text identified in this distribution.',
  })),
  note: 'License fields and files are preserved from each distribution or its identified publisher. A null field is not an inferred license. Native version evidence and original license URLs are recorded above.',
};
writeFileSync(join(output, 'dependencies.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ npmPackages: result.npm.length, pythonPackages: python.length,
  npmWithoutDeclaredLicense: result.npm.filter(item => !item.license).map(item => `${item.name}@${item.version}`),
  npmSupplementedLicenseTexts: appliedSupplements.length,
  npmWithoutLicenseFiles: result.npmUnresolvedLicenseTexts.map(item => `${item.name}@${item.version}`),
  pythonWithoutLicenseFiles: python.filter(item => !item.licenseFiles.length).map(item => `${item.name}@${item.version}`) }));
