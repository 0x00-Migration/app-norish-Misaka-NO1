import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The official installer snapshot used to provision the working 1.2.3 guest expects the
// runtime name "acde", whereas that release archive contains "acdev". Preserve every
// upstream download/checksum/install check and change only these three path spellings.
if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('CI 安装脚本只支持 Linux x86_64');
const version = '1.2.3';
if (process.env.ACDEV_VERSION && process.env.ACDEV_VERSION !== version) throw new Error('升级 acdev 时须一并更新安装适配');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const work = join(root, '.work/acdev-installer');
mkdirSync(work, { recursive: true });
const source = join(work, 'official-install.sh');
execFileSync('curl', ['-fL', '--retry', '3', '--max-time', '60', 'https://dl.0x00.community/acdev/install.sh', '-o', source], { stdio: 'inherit' });
const original = readFileSync(source);
if (createHash('sha256').update(original).digest('hex') !== '3b387f36e666b12a079c806a21232231cae283df61d01817230c57ab64ee2fb6') {
  throw new Error('官方安装器已变化，停止运行，请核对新版本后更新适配。');
}
let script = original.toString('utf8');
for (const [from, to, expected] of [
  ['$stage/runtime/acde"', '$stage/runtime/acdev"', 3],
  ['$unpacked/libexec/acde"', '$unpacked/libexec/acdev"', 2],
  ['../libexec/acde "', '../libexec/acdev "', 1],
]) {
  if (script.split(from).length - 1 !== expected) throw new Error('安装器路径上下文已变化');
  script = script.replaceAll(from, to);
}
const patched = join(work, 'install-matched.sh');
writeFileSync(patched, script);
execFileSync('sh', [patched, '--version', version, '--no-modify-path'], { stdio: 'inherit' });
