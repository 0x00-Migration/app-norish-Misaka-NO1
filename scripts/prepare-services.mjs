import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractDebData } from './extract-deb-data.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = process.env.NORISH_NATIVE_CACHE || resolve(root, '../.tools/native-downloads');
const work = join(root, '.work/services');
const postgres = join(cache, 'postgres17.tgz');
const valkey = join(cache, 'valkey9.tar.gz');
const openssl = join(cache, 'libssl3.deb');
const postgresCopyright = join(cache, 'PostgreSQL-COPYRIGHT');
function verify(file, algorithm, expected, encoding) {
  const actual = createHash(algorithm).update(readFileSync(file)).digest(encoding);
  if (actual !== expected) throw new Error('归档校验失败：' + file);
}
function fetchVerified(file, url, algorithm, expected, encoding) {
  if (existsSync(file)) {
    try { verify(file, algorithm, expected, encoding); return; } catch {}
  }
  mkdirSync(cache, { recursive: true });
  const temporary = file + '.download';
  execFileSync(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-fL', '--retry', '3', '--max-time', '600', url, '-o', temporary], { stdio: 'inherit' });
  verify(temporary, algorithm, expected, encoding);
  renameSync(temporary, file);
}
fetchVerified(postgres, 'https://registry.npmjs.org/@embedded-postgres/linux-x64/-/linux-x64-17.12.0-beta.19.tgz',
  'sha512', '8N6O9R9fadbb8Fnab2DUwhjVr4zKck8+Z1kTuEKiMdPvlzySv1vVNZLCttsv3ErkIkDwvHq0eWBNi9kAmfrPcw==', 'base64');
fetchVerified(valkey, 'https://download.valkey.io/releases/valkey-9.2.1-jammy-x86_64.tar.gz',
  'sha256', '5be088e5480e65d0824a6d9a95cf027aae56a4d6c115c19e00bc42bfbe602397', 'hex');
// Preserve the exact Ubuntu release bytes: its rolling pool pruned this version,
// and the official snapshot intermittently returns 500/503 on clean CI runners.
const bundledOpenSSL = join(root, 'third_party/archives/libssl3_3.0.2-0ubuntu1.30_amd64.deb');
if (existsSync(bundledOpenSSL)) {
  verify(bundledOpenSSL, 'sha256', 'd1b4636e32ac6d3b95d583ac05ac548b1aa248414bae1c51b14f54be0f8fd7bc', 'hex');
  mkdirSync(cache, { recursive: true });
  copyFileSync(bundledOpenSSL, openssl);
}
fetchVerified(openssl, 'https://snapshot.ubuntu.com/ubuntu/20261203T000000Z/pool/main/o/openssl/libssl3_3.0.2-0ubuntu1.30_amd64.deb',
  'sha256', 'd1b4636e32ac6d3b95d583ac05ac548b1aa248414bae1c51b14f54be0f8fd7bc', 'hex');
fetchVerified(postgresCopyright, 'https://raw.githubusercontent.com/postgres/postgres/REL_17_12/COPYRIGHT',
  'sha256', '3d6af92ff8a4c2cdf69afb1cf44edea727922f5cd0cf8b5f72b11cdecac8fdfd', 'hex');
verify(postgres, 'sha512', '8N6O9R9fadbb8Fnab2DUwhjVr4zKck8+Z1kTuEKiMdPvlzySv1vVNZLCttsv3ErkIkDwvHq0eWBNi9kAmfrPcw==', 'base64');
verify(valkey, 'sha256', '5be088e5480e65d0824a6d9a95cf027aae56a4d6c115c19e00bc42bfbe602397', 'hex');
for (const name of ['postgres', 'valkey']) mkdirSync(join(work, name), { recursive: true });
execFileSync('tar', ['-xf', postgres, '-C', join(work, 'postgres')]);
execFileSync('tar', ['-xf', valkey, '-C', join(work, 'valkey')]);
const postgresPackage = join(work, 'postgres/package');
const postgresTarget = join(root, 'runtime/postgres');
cpSync(join(postgresPackage, 'native'), postgresTarget, { recursive: true });
// Npm strips symlinks. Materialize library aliases so Windows can prepare them too.
const links = JSON.parse(readFileSync(join(postgresPackage, 'native/pg-symlinks.json'), 'utf8'));
for (const { source, target } of links) {
  const destination = resolve(postgresTarget, target.replace(/^native\//, ''));
  if (!destination.startsWith(postgresTarget + '/'.replace('/', process.platform === 'win32' ? '\\' : '/'))) {
    throw new Error('Unexpected native library path');
  }
  copyFileSync(resolve(postgresTarget, source.replace(/^native\//, '')), destination);
}
copyFileSync(join(postgresPackage, 'LICENSE.md'), join(postgresTarget, 'LICENSE-embedded-postgres.md'));
copyFileSync(postgresCopyright, join(postgresTarget, 'COPYRIGHT'));
cpSync(join(work, 'valkey/valkey-9.2.1-jammy-x86_64'), join(root, 'runtime/valkey'), { recursive: true });
const opensslWork = join(work, 'openssl');
mkdirSync(opensslWork, { recursive: true });
execFileSync('tar', ['-xf', extractDebData(openssl, opensslWork), '-C', opensslWork]);
mkdirSync(join(root, 'runtime/valkey/lib'), { recursive: true });
for (const library of ['libssl.so.3', 'libcrypto.so.3']) {
  copyFileSync(join(opensslWork, 'usr/lib/x86_64-linux-gnu', library), join(root, 'runtime/valkey/lib', library));
}
copyFileSync(join(opensslWork, 'usr/share/doc/libssl3/copyright'), join(root, 'runtime/valkey/share/OpenSSL-COPYRIGHT'));
for (const executable of ['postgres/bin/postgres', 'postgres/bin/initdb', 'postgres/bin/pg_ctl', 'valkey/bin/valkey-server']) {
  chmodSync(join(root, 'runtime', executable), 0o755);
}
console.log('已准备 PostgreSQL 17.12 和 Valkey 9.2.1，需在 Linux 中验证共享库和启动。');
