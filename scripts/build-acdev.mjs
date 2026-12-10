import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'linux' || process.arch !== 'x64') {
  throw new Error('请在 Linux x86_64 或 Dopame OS 客户机运行 acdev build/install/dev。');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const work = join(root, '.work');
const upstream = join(root, 'upstream');
const runtime = join(root, 'runtime');
const stamp = join(work, 'acdev-runtime.sha256');
const directories = ['patches', 'src', 'scripts', 'third_party'];
const files = ['LICENSE', 'package.json', 'bun.lock'];
const inputs = [...directories, ...files];
mkdirSync(work, { recursive: true });

const run = (command, args, cwd = root, env = process.env) =>
  execFileSync(command, args, { cwd, env, stdio: 'inherit' });

function commandVersion(command, args) {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function buildEnvironment() {
  let path = process.env.PATH;
  if (!commandVersion('node', ['--version']).startsWith('v26.') || commandVersion('bun', ['--version']) !== '1.4.5') {
    const tools = join(work, 'acdev-toolchain');
    const packages = join(tools, 'node_modules');
    const nodeBin = join(packages, 'node-linux-x64/bin');
    const bunBin = join(packages, '@oven/bun-linux-x64/bin');
    if (commandVersion(join(nodeBin, 'node'), ['--version']) !== 'v26.14.0' || commandVersion(join(bunBin, 'bun'), ['--version']) !== '1.4.5') {
      mkdirSync(tools, { recursive: true });
      writeFileSync(join(tools, 'package.json'), JSON.stringify({
        private: true, dependencies: { 'node-linux-x64': '26.14.0', '@oven/bun-linux-x64': '1.4.5' },
      }));
      run('bun', ['install', '--ignore-scripts'], tools);
    }
    path = [nodeBin, bunBin, path].join(delimiter);
  }
  return {
    ...process.env, PATH: path, SKIP_PARSER_API_INSTALL: '1', NEXT_TELEMETRY_DISABLED: '1',
    NORISH_UPSTREAM_DIR: upstream,
    NORISH_NATIVE_CACHE: resolve(root, '../.tools/native-downloads'),
    NORISH_IMPORT_WORK: join(work, 'acdev-import-services'),
    GIT_CEILING_DIRECTORIES: work,
  };
}

function buildFingerprint(revision) {
  const digest = createHash('sha256').update(revision);
  function addFile(relative) {
    const bytes = readFileSync(join(root, relative));
    digest.update(JSON.stringify([relative, createHash('sha256').update(bytes).digest('hex')]));
  }
  function addDirectory(relative) {
    const entries = readdirSync(join(root, relative), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const child = join(relative, entry.name);
      if (entry.isDirectory()) addDirectory(child);
      else addFile(child);
    }
  }
  for (const directory of directories) addDirectory(directory);
  for (const file of files) addFile(file);
  return digest.digest('hex');
}

function prepareRuntime(fingerprint) {
  const env = buildEnvironment();
  const stage = mkdtempSync(join(work, 'acdev-stage-'));
  const previous = existsSync(stamp) ? join(stage, 'previous-runtime') : `${stage}-previous-runtime`;
  try {
    for (const relative of inputs) cpSync(join(root, relative), join(stage, relative), { recursive: true });
    run('node', ['scripts/prepare-upstream.mjs'], stage, env);
    run('bun', ['install', '--ignore-scripts'], join(stage, '.work/upstream'), env);
    run('node', ['--import', 'tsx', 'node_modules/next/dist/bin/next', 'build', '--webpack'], join(stage, '.work/upstream/apps/web'), {
      ...env, SKIP_ENV_VALIDATION: '1', NODE_ENV: 'production', DATABASE_URL: 'postgresql://build:build@localhost:5432/build',
    });
    for (const script of ['prepare-services', 'prepare-media', 'package-upstream', 'prepare-import-services', 'prepare-notices', 'finalize-linux-runtime']) {
      run('node', [`scripts/${script}.mjs`], stage, env);
    }

    if (existsSync(runtime)) renameSync(runtime, previous);
    try {
      renameSync(join(stage, 'runtime'), runtime);
    } catch (error) {
      if (existsSync(previous)) renameSync(previous, runtime);
      throw error;
    }
    writeFileSync(stamp, fingerprint);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

const lock = join(work, 'acdev-build.lock');
let handle;
try {
  handle = openSync(lock, 'wx');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  throw new Error(`已有 acdev 构建，或上一次被中断。请在确认没有构建进程后删除 ${lock} 再重试。`);
}
try {
  if (!existsSync(join(upstream, '.git'))) {
    run('git', ['submodule', 'update', '--init', '--depth', '1', '--', 'upstream']);
  }
  const revision = execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const fingerprint = buildFingerprint(revision);
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== fingerprint || !existsSync(join(runtime, 'target.json'))) {
    prepareRuntime(fingerprint);
  }
  const frontend = await Bun.build({ entrypoints: [join(root, 'native-start.html')], outdir: join(root, 'dist'), target: 'browser' });
  if (!frontend.success) throw new AggregateError(frontend.logs, 'Norish 启动页构建失败');
} finally {
  closeSync(handle);
  rmSync(lock);
}
