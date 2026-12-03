import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(projectRoot, '.work/upstream');
const runtime = join(projectRoot, 'runtime/norish');
const packages = join(runtime, 'packages');
const roots = readdirSync(packages).map(name => join(packages, name))
  .filter(path => existsSync(join(path, 'package.json')));
roots.push(join(runtime, 'apps/web/server'));
// Reuse the fixed upstream's production Docker compiler and resolver. Compiling only the
// entry leaves extensionless TypeScript imports that work in Bun but fail in installed Node sessions.
execFileSync('node', [join(source, 'docker/compile-workspace.mjs'), ...roots], {
  cwd: join(source, 'apps/web'), stdio: 'inherit',
});
copyFileSync(join(source, 'docker/compiled-workspace-hooks.mjs'), join(runtime, 'compiled-workspace-hooks.mjs'));
console.log('已按原版生产构建方式编译服务及全部工作区模块。');
