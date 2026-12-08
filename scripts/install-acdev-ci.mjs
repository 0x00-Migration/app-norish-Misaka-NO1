import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep the validated stable regression toolchain reproducible. The mutable online
// installer now targets 2.x; the 1.2.3 release's own installer already uses its correct
// runtime filename and verifies every archive against the official SHA256SUMS.
if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('CI 安装脚本只支持 Linux x86_64');
const version = '1.2.3-ces.7';
if (process.env.ACDEV_VERSION && process.env.ACDEV_VERSION !== version) throw new Error('升级 acdev 时须一并更新安装适配');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const work = join(root, '.work/acdev-installer');
mkdirSync(work, { recursive: true });
const source = join(work, 'official-install.sh');
const installerUrl = 'https://dl.0x00.community/ces/acdev/ces-7/install.sh';
execFileSync('curl', ['-fL', '--retry', '3', '--max-time', '60', installerUrl, '-o', source], { stdio: 'inherit' });
const original = readFileSync(source);
if (createHash('sha256').update(original).digest('hex') !== '80ef591a24793ff4e73805d9cc7f7c3bfb99070c99879e3efb0602917dbc4088') {
  throw new Error('官方安装器已变化，停止运行，请核对新版本后更新适配。');
}
execFileSync('sh', [source, '--version', version, '--no-modify-path'], { stdio: 'inherit' });
