import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createConnection } from 'node:net';
import { promisify } from 'node:util';
import { nixLdLibraryPath, resolvePersistentDataRoot, shouldReexecForNixLd } from './nixld-sandbox';
import { parserApiFetch } from './parser-transport';
import { socketIsAlive, socketRelay } from './socket-relay';

// Package layout is preserved by backend.files.
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtimeRoot = join(packageRoot, 'runtime');
const dataRoot = process.env.ACDE_APP_DATA;
const initialXdgCacheHome = process.env.XDG_CACHE_HOME;
const socketsRoot = process.env.ACDE_APP_SOCKETS;
const children = new Set<ReturnType<typeof spawn>>();
const stopSignals = new Map<ReturnType<typeof spawn>, NodeJS.Signals>();
let stopping = false;
let dataLock: ReturnType<typeof spawn> | undefined;

function launch(program: string, args: string[], extraEnvironment: Record<string, string> = {}) {
  const child = spawn(program, args, { stdio: 'inherit', env: { ...process.env, ...extraEnvironment } });
  children.add(child);
  // PostgreSQL's SIGTERM waits for every pooled client. SIGINT performs a
  // fast, durable shutdown, including when the desktop closes the channel.
  stopSignals.set(child, program.endsWith('/postgres') ? 'SIGINT' : 'SIGTERM');
  child.on('error', error => {
    console.error('服务启动失败', program, error.message);
    process.exitCode = 1;
    shutdown();
  });
  child.on('exit', code => {
    children.delete(child);
    stopSignals.delete(child);
    if (!stopping) {
      console.error('服务意外退出', program, code);
      process.exitCode = 1;
      shutdown();
    }
  });
  return child;
}

async function command(program: string, args: string[]) {
  const child = spawn(program, args, { stdio: 'inherit', env: process.env });
  children.add(child);
  try {
    await new Promise<void>((resolveDone, reject) => {
      child.once('error', reject);
      child.once('exit', code => code === 0 ? resolveDone() : reject(new Error(program + ' exited ' + code)));
    });
  } finally {
    children.delete(child);
  }
}

function shutdown(signal?: NodeJS.Signals) {
  if (stopping) return;
  stopping = true;
  // The imported Norish server registers its own signal handler after startup.
  // Keep its databases alive while that handler drains HTTP, workers and queues.
  // Native services are stopped by our synchronous exit handler afterwards.
  // Killing PostgreSQL here first raises uncaught errors on its live pool clients.
  if (signal && process.listenerCount(signal) > 0) {
    setTimeout(() => process.exit(process.exitCode || 0), 2500).unref();
    return;
  }
  // Hold the directory lock until the native services have flushed and exited.
  const services = [...children].filter(child => child !== dataLock);
  for (const child of services) child.kill(stopSignals.get(child) || 'SIGTERM');
  void Promise.all(services.map(child => new Promise<void>(resolveDone => {
    if (child.exitCode !== null || child.signalCode !== null) resolveDone();
    else child.once('exit', () => resolveDone());
  }))).then(() => dataLock?.kill('SIGTERM'));
  setTimeout(() => process.exit(process.exitCode || 0), 2500).unref();
}
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
// The runtime preload can exit directly when its control channel closes.
// exit handlers must remain synchronous; native children finish their own flush.
process.once('exit', () => {
  for (const child of children) child.kill(stopSignals.get(child) || 'SIGTERM');
});

async function waitForFile(path: string) {
  const deadline = Date.now() + 30_000;
  while (!existsSync(path)) {
    if (stopping || Date.now() > deadline) throw new Error('服务未就绪：' + path);
    await new Promise(resolveDone => setTimeout(resolveDone, 100));
  }
}

async function connectPostgres(host: string) {
  const requireRuntime = createRequire(join(runtimeRoot, 'norish/package.json'));
  const { Client } = requireRuntime('pg');
  const deadline = Date.now() + 30_000;
  while (!stopping && Date.now() < deadline) {
    const client = new Client({ host, user: 'norish', database: 'postgres', connectionTimeoutMillis: 1000 });
    try {
      await client.connect();
      return client;
    } catch {
      await client.end().catch(() => {});
      await new Promise(resolveDone => setTimeout(resolveDone, 250));
    }
  }
  throw new Error('PostgreSQL 未能在 30 秒内接收连接');
}

async function freeLoopbackPort(python: string): Promise<number> {
  // JS listen(0) is redirected to AF_UNIX by acdev. Ask the bundled native interpreter instead.
  const { stdout } = await promisify(execFile)(python, ['-B', '-c',
    'import socket\ns = socket.socket()\ns.bind(("127.0.0.1", 0))\nprint(s.getsockname()[1])\ns.close()'],
    { timeout: 5000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  const port = Number(stdout.trim());
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('无法分配网页读取服务端口');
  return port;
}

async function waitForLoopback(port: number) {
  const deadline = Date.now() + 30_000;
  while (!stopping && Date.now() < deadline) {
    const ready = await new Promise<boolean>(resolveDone => {
      const socket = createConnection({ host: '127.0.0.1', port });
      socket.setTimeout(500);
      socket.once('connect', () => { socket.destroy(); resolveDone(true); });
      socket.once('error', () => { socket.destroy(); resolveDone(false); });
      socket.once('timeout', () => { socket.destroy(); resolveDone(false); });
    });
    if (ready) return;
    await new Promise(resolveDone => setTimeout(resolveDone, 100));
  }
  throw new Error('网页读取服务未能在 30 秒内就绪');
}

async function tryAcquireDataLock(python: string, lockRoot: string): Promise<boolean> {
  const lockFile = join(lockRoot, 'instance.lock');
  const script = [
    'import fcntl, sys, time',
    'f = open(sys.argv[1], "a+")',
    'try:',
    '  fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)',
    'except BlockingIOError:',
    '  sys.stdout.write("BUSY\\n")',
    '  sys.stdout.flush()',
    '  sys.exit(0)',
    'sys.stdout.write("LOCKED\\n")',
    'sys.stdout.flush()',
    'while True: time.sleep(3600)',
  ].join('\n');
  const child = spawn(python, ['-B', '-c', script, lockFile], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, PYTHONHOME: join(runtimeRoot, 'python'), PYTHONDONTWRITEBYTECODE: '1', PYTHONNOUSERSITE: '1' },
  });
  children.add(child);
  stopSignals.set(child, 'SIGTERM');
  return new Promise<boolean>((resolveLock, rejectLock) => {
    let settled = false;
    let acquired = false;
    let out = '';
    child.stdout?.on('data', chunk => {
      out += chunk.toString('utf8');
      if (!settled && out.includes('LOCKED')) {
        settled = true;
        acquired = true;
        dataLock = child;
        resolveLock(true);
      } else if (!settled && out.includes('BUSY')) {
        settled = true;
        resolveLock(false);
      }
    });
    child.on('error', error => {
      children.delete(child);
      stopSignals.delete(child);
      if (!settled) { settled = true; rejectLock(error); }
    });
    child.on('exit', code => {
      children.delete(child);
      stopSignals.delete(child);
      if (!settled) {
        settled = true;
        rejectLock(new Error('无法获取数据目录锁（退出码 ' + code + '）'));
      } else if (acquired && !stopping) {
        console.error('数据目录锁进程意外退出', code);
        process.exitCode = 1;
        shutdown();
      }
    });
  });
}

async function startImportServices(activeDataRoot: string) {
  const pythonRoot = join(runtimeRoot, 'python');
  const python = join(pythonRoot, 'bin/python3.15');
  const parserApp = join(runtimeRoot, 'norish/apps/parser-api');
  const obscura = join(runtimeRoot, 'obscura/obscura');
  for (const path of [python, join(parserApp, 'app/main.py'), obscura, join(runtimeRoot, 'obscura/obscura-worker')]) {
    if (!existsSync(path)) throw new Error('安装包缺少导入服务文件：' + path);
  }
  const home = join(activeDataRoot, 'import-services');
  const directories = { HOME: home, XDG_CACHE_HOME: join(home, 'cache'), XDG_CONFIG_HOME: join(home, 'config'), TMPDIR: join(home, 'tmp') };
  for (const directory of Object.values(directories)) await mkdir(directory, { recursive: true });
  const tools = join(activeDataRoot, 'bin');
  await mkdir(tools, { recursive: true });
  const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
  // The version-locked module is bundled with Python. Its launcher lives in application data,
  // so the original downloader's writable tool directory never points at the installation.
  await writeFile(join(tools, 'yt-dlp'), `#!/bin/sh\nexport PYTHONHOME=${quote(pythonRoot)}\nexport PYTHONDONTWRITEBYTECODE=1\nexec ${quote(python)} -B -m yt_dlp "$@"\n`, { mode: 0o700 });
  process.env.YT_DLP_BIN_DIR = tools;
  const parserSocket = join(socketsRoot!, 'p.sock');
  launch(python, ['-B', '-m', 'uvicorn', 'app.main:app', '--app-dir', parserApp, '--uds', parserSocket, '--no-access-log'], {
    ...directories, PYTHONHOME: pythonRoot, PYTHONDONTWRITEBYTECODE: '1', PYTHONNOUSERSITE: '1',
    // This child stays in the runtime's process group. The upstream detached parser's parent
    // watchdog is deliberately not enabled: it would signal this whole group.
    PARSER_API_PARENT_PID: '',
  });
  await waitForFile(parserSocket);
  process.env.PARSER_API_SOCKET = parserSocket;
  const deadline = Date.now() + 30_000;
  while (!stopping) {
    const healthy = await parserApiFetch('http://127.0.0.1/health', { signal: AbortSignal.timeout(1000) }).then(response => response.ok).catch(() => false);
    if (healthy) break;
    if (Date.now() >= deadline) throw new Error('菜谱解析服务未能在 30 秒内就绪');
    await new Promise(resolveDone => setTimeout(resolveDone, 100));
  }
  if (stopping) throw new Error('应用已停止');
  const port = await freeLoopbackPort(python);
  const token = randomBytes(32).toString('hex');
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.http_proxy || process.env.HTTP_PROXY || process.env.all_proxy || process.env.ALL_PROXY;
  const args = ['serve', '--host', '127.0.0.1', '--port', String(port), '--stealth'];
  if (proxy) args.push('--proxy', proxy);
  launch(obscura, args, { ...directories, OBSCURA_CDP_TOKEN: token });
  await waitForLoopback(port);
  Object.assign(process.env, {
    PARSER_API_SOCKET: parserSocket,
    OBSCURA_ENDPOINT: `ws://127.0.0.1:${port}`,
    OBSCURA_CDP_TOKEN: token,
    NORISH_BUNDLED_OBSCURA: '1',
  });
}

async function start() {
  if (process.platform !== 'linux') throw new Error('随包 PostgreSQL 和 Valkey 需要 Linux x86_64 验证环境');
  if (!dataRoot || !socketsRoot) throw new Error('缺少运行时应用数据和套接字目录');
  const effectiveDataRoot = resolvePersistentDataRoot(dataRoot, initialXdgCacheHome);
  await mkdir(effectiveDataRoot, { recursive: true, mode: 0o700 });
  if (effectiveDataRoot === dataRoot) return startPrimary(effectiveDataRoot, socketsRoot);

  // acdes 0.2.1 isolates /run and the network for each window, but binds this
  // app's cache into every window. Pathname Unix sockets work across netns.
  const sharedSocket = join(effectiveDataRoot, 'http.sock');
  const serviceSockets = join(effectiveDataRoot, 'ipc');
  if (Buffer.byteLength(join(serviceSockets, '.s.PGSQL.5432')) > 103) throw new Error('应用共享套接字路径过长');
  await mkdir(serviceSockets, { recursive: true, mode: 0o700 });
  const python = join(runtimeRoot, 'python/bin/python3.15');
  const ownBackend = async () => {
    // Do not overlap PostgreSQL/Valkey with the previous window's shutdown,
    // even if its lock helper was terminated before its native children.
    const deadline = Date.now() + 30_000;
    while (await socketIsAlive(join(serviceSockets, '.s.PGSQL.5432')) || await socketIsAlive(join(serviceSockets, 'v.sock'))) {
      if (stopping || Date.now() > deadline) throw new Error('前一窗口的数据库仍在关闭，请稍后重试');
      await new Promise(resolveDone => setTimeout(resolveDone, 100));
    }
    await unlink(sharedSocket).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; });
    await startPrimary(effectiveDataRoot, serviceSockets);
    const privateHttp = join(socketsRoot, '80.sock');
    const readyDeadline = Date.now() + 60_000;
    while (!await socketIsAlive(privateHttp)) {
      if (stopping || Date.now() > readyDeadline) throw new Error('共享网页服务未就绪');
      await new Promise(resolveDone => setTimeout(resolveDone, 100));
    }
    await socketRelay(sharedSocket, privateHttp);
    console.log('Norish: shared backend ready');
  };
  if (await tryAcquireDataLock(python, effectiveDataRoot)) return ownBackend();

  const relay = await socketRelay(80, sharedSocket);
  console.log('Norish: window connected to shared backend');
  while (!stopping) {
    await new Promise(resolveDone => setTimeout(resolveDone, 500));
    if (await socketIsAlive(sharedSocket)) continue;
    if (!await tryAcquireDataLock(python, effectiveDataRoot)) continue;
    await relay.close();
    return ownBackend();
  }
}

async function startPrimary(effectiveDataRoot: string, databaseSockets: string) {
  const postgresBin = join(runtimeRoot, 'postgres/bin');
  const valkeyBin = join(runtimeRoot, 'valkey/bin/valkey-server');
  const norishRoot = join(runtimeRoot, 'norish');
  const mediaBin = join(runtimeRoot, 'media/bin');
  const entry = join(norishRoot, 'apps/web/server/index.js');
  for (const path of [join(postgresBin, 'postgres'), valkeyBin, entry, join(mediaBin, 'ffmpeg')]) {
    if (!existsSync(path)) throw new Error('安装包缺少所需文件：' + path);
  }
  process.env.PATH = [mediaBin, process.env.PATH].filter(Boolean).join(':');
  process.env.FFMPEG_BIN = join(mediaBin, 'ffmpeg');
  const databaseRoot = join(effectiveDataRoot, 'postgres');
  const firstBoot = !existsSync(join(databaseRoot, 'PG_VERSION'));
  if (firstBoot) {
    await command(join(postgresBin, 'initdb'), ['-D', databaseRoot, '-U', 'norish', '--auth=trust', '--encoding=UTF8', '--no-locale']);
  }
  launch(join(postgresBin, 'postgres'), ['-D', databaseRoot, '-k', databaseSockets, '-c', 'listen_addresses=', '-c', 'unix_socket_permissions=0700']);
  await waitForFile(join(databaseSockets, '.s.PGSQL.5432'));
  const setupClient = await connectPostgres(databaseSockets);
  try {
    const result = await setupClient.query("SELECT 1 FROM pg_database WHERE datname = 'norish'");
    if (result.rowCount === 0) await setupClient.query('CREATE DATABASE norish');
  } finally {
    await setupClient.end();
  }
  const valkeySocket = join(databaseSockets, 'v.sock');
  const valkeyData = join(effectiveDataRoot, 'valkey');
  await mkdir(valkeyData, { recursive: true });
  launch(valkeyBin, ['--port', '0', '--unixsocket', valkeySocket, '--unixsocketperm', '700', '--dir', valkeyData, '--appendonly', 'yes', '--daemonize', 'no'], {
    LD_LIBRARY_PATH: [join(runtimeRoot, 'valkey/lib'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':'),
  });
  await waitForFile(valkeySocket);
  const keyPath = join(effectiveDataRoot, 'master-key');
  try {
    await writeFile(keyPath, randomBytes(32).toString('base64'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  Object.assign(process.env, {
    NODE_ENV: 'production',
    AUTH_URL: 'http://acde.local',
    TRUSTED_ORIGINS: 'http://acde.local,http://localhost',
    DATABASE_URL: 'postgresql://norish@localhost/norish?host=' + encodeURIComponent(databaseSockets),
    VALKEY_URL: 'valkey+unix://' + valkeySocket,
    MASTER_KEY: (await readFile(keyPath, 'utf8')).trim(),
    UPLOADS_DIR: join(effectiveDataRoot, 'uploads'),
    ENABLE_REGISTRATION: 'true',
    INGREDIENT_CATALOGUE_URL: '',
    XDG_CACHE_HOME: join(effectiveDataRoot, 'cache'),
    XDG_CONFIG_HOME: join(effectiveDataRoot, 'config'),
    TMPDIR: join(effectiveDataRoot, 'tmp'),
  });
  await mkdir(process.env.UPLOADS_DIR!, { recursive: true });
  for (const key of ['XDG_CACHE_HOME', 'XDG_CONFIG_HOME', 'TMPDIR']) await mkdir(process.env[key]!, { recursive: true });
  await startImportServices(effectiveDataRoot);
  process.chdir(norishRoot);
  if (!process.versions.bun) {
    await import(pathToFileURL(join(norishRoot, 'compiled-workspace-hooks.mjs')).href);
  }
  await import(pathToFileURL(entry).href);
}

if (shouldReexecForNixLd(existsSync)) {
  const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, LD_LIBRARY_PATH: nixLdLibraryPath(process.env.LD_LIBRARY_PATH), NORISH_NIXLD_REEXEC: '1' },
  });
  for (const sig of ['SIGINT', 'SIGTERM'] as const) process.once(sig, () => child.kill(sig));
  child.on('exit', (code, sig) => process.exit(sig ? 1 : (code ?? 0)));
} else {
  start().catch(error => {
    console.error('Norish 启动失败', error);
    process.exitCode = 1;
    shutdown();
  });
}
