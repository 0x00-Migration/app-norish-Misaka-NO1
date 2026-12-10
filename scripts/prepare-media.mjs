import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('媒体工具须在 Linux x86_64 构建。');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = process.env.NORISH_NATIVE_CACHE || resolve(root, '../.tools/native-downloads');
const target = join(root, 'runtime/media');
mkdirSync(cache, { recursive: true });
mkdirSync(join(target, 'bin'), { recursive: true });
const assets = [
  ['ffmpeg-b6.1.1-linux-x64.gz', 'ffmpeg-linux-x64.gz', 'bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa'],
  ['ffmpeg-b6.1.1.README', 'linux-x64.README', '72f4b1b06d419d22ace6e7cc75f06826f90737345aa0b1736158929f4aacc537'],
  ['ffmpeg-b6.1.1.LICENSE', 'linux-x64.LICENSE', '8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903'],
];
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
for (const [file, asset, expected] of assets) {
  const path = join(cache, file);
  if (!existsSync(path) || sha256(path) !== expected) {
    const temporary = path + '.download';
    execFileSync('curl', ['-fL', '--retry', '3', '--max-time', '600',
      `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/${asset}`, '-o', temporary], { stdio: 'inherit' });
    if (sha256(temporary) !== expected) throw new Error('媒体工具下载校验失败：' + file);
    renameSync(temporary, path);
  }
}
const binary = join(target, 'bin/ffmpeg');
writeFileSync(binary, gunzipSync(readFileSync(join(cache, assets[0][0]))));
chmodSync(binary, 0o755);
copyFileSync(join(cache, assets[1][0]), join(target, 'README-ffmpeg.txt'));
copyFileSync(join(cache, assets[2][0]), join(target, 'LICENSE-GPL-3.0.txt'));
const version = execFileSync(binary, ['-version'], { encoding: 'utf8' }).split('\n')[0];
if (!version.startsWith('ffmpeg version 7.0.2-static')) throw new Error('实际 FFmpeg 版本不符：' + version);
writeFileSync(join(target, 'metadata.json'), JSON.stringify({
  platform: 'linux', arch: 'x64', version, releaseTag: 'b6.1.1',
  archiveSha256: assets[0][2], binarySha256: sha256(binary),
  source: 'https://github.com/eugeneware/ffmpeg-static/releases/tag/b6.1.1',
  note: 'The release tag is b6.1.1; its actual Linux binary reports FFmpeg 7.0.2. See the bundled build README and license.',
}, null, 2));
console.log(version);
