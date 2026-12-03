import { createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, readdirSync, readlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const store = join(root, 'runtime/norish/node_modules/.bun');
const tarPackage = readdirSync(store).find(name => name.startsWith('tar-stream@'));
if (!tarPackage) throw new Error('先准备原版运行依赖');
const tar = createRequire(import.meta.url)(join(store, tarPackage, 'node_modules/tar-stream'));
const pack = tar.pack();
mkdirSync(join(root, '.work'), { recursive: true });
const destination = join(root, '.work/norish-linux-source.tar.gz');
const completed = pipeline(pack, createGzip({ level: 1 }), createWriteStream(destination));
const omittedLinks = [];
let files = 0;
async function entry(header, content) {
  await new Promise((done, reject) => pack.entry(header, content, error => error ? reject(error) : done()));
}
async function visit(file) {
  const stat = lstatSync(file);
  const name = relative(root, file).split(sep).join('/');
  const header = { name, uid: 0, gid: 0, mode: stat.isDirectory() ? 0o755 : 0o644, mtime: new Date(0) };
  if (stat.isSymbolicLink()) {
    const target = resolve(dirname(file), readlinkSync(file));
    if (!target.startsWith(root + sep)) throw new Error('链接超出工程：' + name);
    if (!existsSync(target)) { omittedLinks.push(name); return; }
    await entry({ ...header, type: 'symlink', linkname: relative(dirname(file), target).split(sep).join('/') }, '');
  } else if (stat.isDirectory()) {
    await entry({ ...header, type: 'directory' }, '');
    for (const child of readdirSync(file).sort()) await visit(join(file, child));
  } else if (stat.isFile()) {
    if (/^runtime\/(postgres|valkey|python|media)\/bin\//.test(name) || /^runtime\/obscura\/(obscura|obscura-worker)$/.test(name)) header.mode = 0o755;
    const output = pack.entry({ ...header, size: stat.size });
    await pipeline(createReadStream(file), output);
    files++;
  }
}
for (const name of ['src', 'scripts', 'patches', 'third_party', '.acde-sdk', 'node_modules', 'package.json', 'bun.lock', 'acde.config.jsonc', 'acde.config.schema.json', 'LICENSE', 'README.md']) {
  await visit(join(root, name));
}
for (const name of ['norish', 'postgres', 'valkey', 'target.json', 'python', 'obscura', 'media', 'notices', 'import-services.json']) {
  const file = join(root, 'runtime', name);
  if (existsSync(file)) await visit(file);
}
// The Linux-only Python preparation step needs its pinned source/lock, not the full web build tree.
for (const name of ['app', 'pyproject.toml', 'uv.lock']) {
  await visit(join(root, '.work/upstream/apps/parser-api', name));
}
pack.finalize();
await completed;
writeFileSync(join(root, '.work/archive-linux.json'), JSON.stringify({ files, omittedLinks }, null, 2));
console.log('Linux 归档已生成：' + destination + '，文件数 ' + files);
