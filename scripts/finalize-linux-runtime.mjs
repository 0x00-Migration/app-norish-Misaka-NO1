import { chmodSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtime = join(root, 'runtime');
const store = join(runtime, 'norish/node_modules/.bun');
for (const entry of readdirSync(store, { withFileTypes: true })) {
  if (!entry.isDirectory() || !/(?:win32|darwin)-/.test(entry.name)) continue;
  const target = resolve(store, entry.name);
  if (!target.startsWith(store + sep)) throw new Error('Unexpected package path');
  // Generated optional packages for other platforms are excluded from the Linux artifact.
  rmSync(target, { recursive: true, force: true });
}
let nativeCount = 0;
function checkElf(file) {
  const data = readFileSync(file);
  if (data[0] !== 0x7f || data.toString('ascii', 1, 4) !== 'ELF' || data[4] !== 2 ||
      data[5] !== 1 || data.readUInt16LE(18) !== 62) {
    throw new Error('需要 Linux x86_64 ELF：' + file);
  }
}
function visit(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (entry.isFile() && entry.name.endsWith('.node')) {
      if (/(?:win32|darwin|arm64|ia32)/.test(entry.name)) {
        if (!file.startsWith(runtime + sep)) throw new Error('Unexpected native module path');
        rmSync(file);
        continue;
      }
      checkElf(file);
      nativeCount++;
    }
  }
}
visit(join(runtime, 'norish/node_modules'));
const dynamicExecutables = ['postgres/bin/postgres', 'postgres/bin/initdb', 'valkey/bin/valkey-server', 'python/bin/python3.15', 'obscura/obscura', 'obscura/obscura-worker'];
const ldWrapper = `#!/bin/sh
self_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
bin="$self_dir/$(basename -- "$0").bin"
if [ -x /lib64/ld-linux-x86-64.so.2 ]; then
  exec "$bin" "$@"
fi
if [ -x /run/current-system/sw/share/nix-ld/lib/ld.so ]; then
  lib_dir=$(CDPATH= cd -- "$self_dir/../lib" 2>/dev/null && pwd || true)
  lp="/run/current-system/sw/share/nix-ld/lib"
  [ -n "$lib_dir" ] && lp="$lib_dir:$lp"
  lp="$self_dir:$lp"
  [ -n "\${LD_LIBRARY_PATH:-}" ] && lp="$LD_LIBRARY_PATH:$lp"
  exec /run/current-system/sw/share/nix-ld/lib/ld.so --argv0 "$0" --library-path "$lp" "$bin" "$@"
fi
exec "$bin" "$@"
`;
for (const file of dynamicExecutables) {
  const target = join(runtime, file);
  const realElf = `${target}.bin`;
  if (existsSync(realElf)) {
    checkElf(realElf);
  } else {
    checkElf(target);
    renameSync(target, realElf);
  }
  writeFileSync(target, ldWrapper, { mode: 0o755 });
  chmodSync(target, 0o755);
}
checkElf(join(runtime, 'media/bin/ffmpeg'));
const importServices = JSON.parse(readFileSync(join(runtime, 'import-services.json'), 'utf8'));
if (importServices.platform !== 'linux' || importServices.arch !== 'x64') throw new Error('导入服务不是 Linux x86_64 产物');
writeFileSync(join(runtime, 'target.json'), JSON.stringify({
  platform: 'linux', arch: 'x64', buildPlatform: process.platform,
  upstream: '0f147fe5cff3b49b763a602da36fcc0d935387e0',
  postgres: '17.12', valkey: '9.2.1', nativeModules: nativeCount,
  python: importServices.python, obscura: importServices.obscura,
}, null, 2));
console.log('Linux x86_64 ELF 检查通过，原生模块数量：' + nativeCount);
