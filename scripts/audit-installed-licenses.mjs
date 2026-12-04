import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const packageRoot = resolve(process.argv[2] || '');
const sourceCommit = process.env.NORISH_SOURCE_COMMIT;
if (!process.argv[2]) throw Error('Pass the installed program package directory.');
if (!/^[0-9a-f]{40}$/.test(sourceCommit ?? '')) throw Error('Set the actual NORISH_SOURCE_COMMIT.');
const runtime = resolve(packageRoot, 'backend/runtime');
const inventory = JSON.parse(readFileSync(resolve(runtime, 'notices/dependencies.json'), 'utf8'));
const failures = [];
let hashedFiles = 0, pythonLicenseFiles = 0;
function check(relative, expected) {
  const path = resolve(runtime, relative);
  if (!path.startsWith(runtime + sep)) throw Error('Inventory path escapes runtime: ' + relative);
  if (!existsSync(path)) { failures.push({ path: relative, error: 'missing' }); return; }
  if (expected) {
    hashedFiles++;
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (actual !== expected) failures.push({ path: relative, error: 'sha256 mismatch' });
  }
}
for (const row of inventory.nativeLicenseFiles) check(row.path, row.sha256);
for (const row of inventory.nativeLicenseSources) check('notices/native/' + row.file, row.sha256);
for (const row of inventory.nativeComponents) {
  check(row.licenseFile);
  for (const file of row.binaries) check(file.path, file.sha256);
}
for (const row of inventory.npm) {
  check(row.manifest);
  for (const file of row.licenseFiles) check(file.path, file.sha256);
}
for (const row of inventory.python) {
  for (const file of row.licenseFiles) { check(file); pythonLicenseFiles++; }
}
const result = {
  time: new Date().toISOString(), sourceCommit,
  archiveSha256: process.env.NORISH_ARCHIVE_SHA256,
  frontendBuildId: readFileSync(resolve(runtime, 'norish/apps/web/.next/BUILD_ID'), 'utf8').trim(),
  method: 'Read-only installed inventory: verify recorded hashes; check Python license paths for existence.',
  supplementedPackages: inventory.npmLicenseSupplements?.length ?? 0,
  unresolvedLicenseTexts: inventory.npmUnresolvedLicenseTexts,
  npmPackages: inventory.npm.length, pythonPackages: inventory.python.length,
  nativeComponents: inventory.nativeComponents.length, hashedFiles, pythonLicenseFiles,
  npmWithoutDeclaredLicense: inventory.npm.filter(row => !row.license).map(row => row.name + '@' + row.version),
  npmWithoutLicenseFiles: inventory.npm.filter(row => !row.licenseFiles.length).map(row => row.name + '@' + row.version),
  pythonWithoutLicenseFiles: inventory.python.filter(row => !row.licenseFiles.length).map(row => row.name + '@' + row.version),
  failures, legalReviewClaimed: false,
};
result.passed = failures.length === 0 && !result.npmWithoutDeclaredLicense.length
  && !result.npmWithoutLicenseFiles.length && !result.pythonWithoutLicenseFiles.length;
console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;
