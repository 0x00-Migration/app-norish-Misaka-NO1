import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareProductionOverrides } from './prepare-production-overrides.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, '.work/upstream');
const target = join(root, 'runtime/norish');
if (!existsSync(join(source, 'apps/web/.next/BUILD_ID'))) throw new Error('请先完成原版生产构建');
mkdirSync(target, { recursive: true });
const manifest = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
manifest.workspaces = { ...manifest.workspaces, packages: ['apps/web', 'packages/*'] };
delete manifest.devDependencies;
// The acdev launcher opens its setup connection with the same driver as Norish.
manifest.dependencies = { ...manifest.dependencies, pg: 'catalog:' };
prepareProductionOverrides(root, target, manifest);
writeFileSync(join(target, 'package.json'), JSON.stringify(manifest, null, 2));
cpSync(join(source, 'pnpm-workspace.yaml'), join(target, 'pnpm-workspace.yaml'));
const include = path => !['node_modules', '.next', 'dist', '__tests__', '.turbo'].includes(path.split(/[\\/]/).pop());
cpSync(join(source, 'packages'), join(target, 'packages'), { recursive: true, filter: include });
mkdirSync(join(target, 'apps/web'), { recursive: true });
for (const item of ['package.json', 'tsconfig.json', 'server', 'public']) {
  cpSync(join(source, 'apps/web', item), join(target, 'apps/web', item), { recursive: true, filter: include });
}
const nextRoot = join(target, 'apps/web/.next');
mkdirSync(nextRoot, { recursive: true });
for (const item of readdirSync(join(source, 'apps/web/.next'))) {
  if (['cache', 'dev', 'standalone', 'diagnostics', 'types', 'lock'].includes(item)) continue;
  cpSync(join(source, 'apps/web/.next', item), join(nextRoot, item), { recursive: true });
}
const bun = process.env.BUN_EXECUTABLE || 'bun';
// All required application dependencies are declared by the workspaces. Auto-installed
// peer integrations (for example better-auth's schema-generation CLI) are build tools,
// not services used by the installed application. Keep native optional packages.
const install = spawnSync(bun, ['install', '--production', '--omit=peer', '--ignore-scripts', '--os=linux', '--cpu=x64', '--libc=glibc'], { cwd: target, stdio: 'inherit' });
if (install.status !== 0) throw new Error('运行依赖安装失败');
rmSync(join(target, 'node_modules/.bun-cache'), { recursive: true, force: true });
const compile = spawnSync(bun, [join(root, 'scripts/transpile-server.ts')], { cwd: root, stdio: 'inherit' });
if (compile.status !== 0) throw new Error('自定义后端编译失败');
writeFileSync(join(root, 'runtime/target.json'), JSON.stringify({
  platform: process.platform, arch: process.arch, upstream: '0f147fe5cff3b49b763a602da36fcc0d935387e0',
}, null, 2));
console.log('已准备页面和后端。Linux 安装包还需要匹配的原生依赖与随包服务。');
