import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pin the CES installer and let it verify each archive against the release SHA256SUMS.
if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('CI 安装脚本只支持 Linux x86_64');
const version = '1.2.3-ces.11';
if (process.env.ACDEV_VERSION && process.env.ACDEV_VERSION !== version) throw new Error('升级 acdev 时须一并更新安装适配');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const work = join(root, '.work/acdev-installer');
mkdirSync(work, { recursive: true });
const source = join(work, 'official-install.sh');
const installerUrl = 'https://dl.0x00.community/ces/acdev/ces-11/install.sh';
execFileSync('curl', ['-fL', '--retry', '3', '--max-time', '60', installerUrl, '-o', source], { stdio: 'inherit' });
const original = readFileSync(source);
if (createHash('sha256').update(original).digest('hex') !== '7fc074dfe0a7217fa18560f90331238323f16b55b3b5601b7f379bbee58b22cc') {
  throw new Error('官方安装器已变化，停止运行，请核对新版本后更新适配。');
}
execFileSync('sh', [source, '--version', version, '--no-modify-path'], { stdio: 'inherit' });
