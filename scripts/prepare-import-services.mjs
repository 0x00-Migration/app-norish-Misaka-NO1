import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run on the Linux build machine, never on an end user's first app launch.
if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('导入服务须在 Linux x86_64 构建；不要在目标机器上现场安装。');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = process.env.NORISH_NATIVE_CACHE || resolve(root, '../.tools/native-downloads');
const work = process.env.NORISH_IMPORT_WORK || join(root, '.work/import-services');
const runtime = join(root, 'runtime');
const pythonVersion = '3.15.0';
const uvVersion = '0.13.9';
const obscuraVersion = '0.2.7-norish.1';
const uvSha256 = 'a7fbaff2b9a271d85c1bdb540941090fd1ce011797b4abeb48e4dcd39c2471d5';
const obscuraSha256 = '857f8ffbdc07346ec7257551d48dd17e49ce94c1ff89ca36d47d8a1dd7831d85';
for (const directory of [cache, work, runtime]) mkdirSync(directory, { recursive: true });
const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');

function download(name, url, expected) {
  const file = join(cache, name);
  if (existsSync(file) && (!expected || sha256(file) === expected)) return file;
  const temporary = file + '.download';
  execFileSync('curl', ['-fL', '--retry', '3', '--max-time', '600', url, '-o', temporary], { stdio: 'inherit' });
  if (expected && sha256(temporary) !== expected) throw new Error('下载校验失败：' + name);
  renameSync(temporary, file);
  return file;
}

const uvArchive = download(`uv-${uvVersion}-linux-x64.tar.gz`, `https://releases.astral.sh/github/uv/releases/download/${uvVersion}/uv-x86_64-unknown-linux-gnu.tar.gz`, uvSha256);
execFileSync('tar', ['-xf', uvArchive, '-C', work]);
const uv = join(work, 'uv-x86_64-unknown-linux-gnu/uv');
const pythonDownloads = join(work, 'python-downloads');
const environment = {
  ...process.env, UV_CACHE_DIR: join(work, 'uv-cache'),
  UV_PYTHON_INSTALL_DIR: pythonDownloads, UV_PYTHON_BIN_DIR: join(work, 'python-bin'),
};
execFileSync(uv, ['python', 'install', pythonVersion, '--no-bin'], { env: environment, stdio: 'inherit' });
const pythonSource = join(pythonDownloads, `cpython-${pythonVersion}-linux-x86_64-gnu`);
const pythonTarget = join(runtime, 'python');
// Materialize aliases: no links may point back to the builder's Python cache after relocation.
cpSync(pythonSource, pythonTarget, { recursive: true, dereference: true });
const python = join(pythonTarget, 'bin/python3.15');
const source = join(root, '.work/upstream/apps/parser-api');
if (!existsSync(join(source, 'uv.lock'))) throw new Error('缺少固定上游 parser-api 和 uv.lock，请先准备构建副本。');
const requirements = join(work, 'parser-requirements.lock');
execFileSync(uv, ['export', '--project', source, '--python', python, '--locked', '--no-dev', '--no-emit-project', '--group', 'yt-dlp', '--format', 'requirements-txt', '--output-file', requirements], { env: environment, stdio: ['ignore', 'ignore', 'inherit'] });
// Some pinned pure-Python dependencies (jstyleson) publish only an sdist. Build those here,
// with pinned build tools, while still requiring the upstream lock's artifact hashes.
const buildConstraints = join(root, 'scripts/python-build-constraints.txt');
execFileSync(uv, ['pip', 'install', '--python', python, '--target', join(pythonTarget, 'lib/python3.15/site-packages'), '--require-hashes', '--no-deps', '--build-constraint', buildConstraints, '-r', requirements], { env: environment, stdio: 'inherit' });
const parserTarget = join(runtime, 'norish/apps/parser-api');
mkdirSync(parserTarget, { recursive: true });
for (const name of ['app', 'pyproject.toml', 'uv.lock']) cpSync(join(source, name), join(parserTarget, name), { recursive: true });
if (existsSync(join(source, 'README.md'))) cpSync(join(source, 'README.md'), join(parserTarget, 'README.md'));
else writeFileSync(join(parserTarget, 'README.md'), '# Norish parser API\n\nBundled from Norish v0.27.0-beta. See LICENSE-Norish and requirements.lock.\n');
cpSync(requirements, join(parserTarget, 'requirements.lock'));
cpSync(join(root, 'LICENSE'), join(parserTarget, 'LICENSE-Norish'));

const archive = download(`obscura-${obscuraVersion}-linux-x64.tar.gz`, `https://github.com/norish-recipes/obscura/releases/download/v${obscuraVersion}/obscura-x86_64-linux-stealth.tar.gz`, obscuraSha256);
const obscura = join(runtime, 'obscura');
mkdirSync(obscura, { recursive: true });
execFileSync('tar', ['-xf', archive, '-C', obscura, 'obscura', 'obscura-worker']);
for (const name of ['obscura', 'obscura-worker']) chmodSync(join(obscura, name), 0o755);
for (const name of ['LICENSE', 'README.md']) {
  const file = download(`obscura-${obscuraVersion}-${name}`, `https://raw.githubusercontent.com/norish-recipes/obscura/v${obscuraVersion}/${name}`);
  cpSync(file, join(obscura, name));
}
writeFileSync(join(runtime, 'import-services.json'), JSON.stringify({
  platform: 'linux', arch: 'x64', python: pythonVersion, uv: uvVersion, uvSha256,
  obscura: obscuraVersion, obscuraSha256, parserLockSha256: sha256(join(source, 'uv.lock')),
  requirementsSha256: sha256(requirements),
  buildConstraintsSha256: sha256(buildConstraints),
  note: 'Build metadata only; runtime acceptance is recorded separately.',
}, null, 2));
console.log('已准备随包 Python、锁定解析依赖和 Obscura；运行验收由 Gemini 执行。');
