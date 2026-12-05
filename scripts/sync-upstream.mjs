import { cpSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, '.work/upstream');
if (!existsSync(resolve(source, 'apps/web/package.json'))) {
  throw new Error('请先运行 node scripts/prepare-upstream.mjs 准备构建副本。');
}
const baseArgs = ['apply', '--ignore-space-change', '--directory=.work/upstream'];
for (const name of readdirSync(resolve(root, 'patches')).filter(name => name.endsWith('.patch')).sort()) {
  const path = resolve(root, 'patches', name);
  const applied = spawnSync('git', [...baseArgs, '--reverse', '--check', path], { cwd: root, encoding: 'utf8' });
  if (applied.status === 0) continue;
  const applicable = spawnSync('git', [...baseArgs, '--check', path], { cwd: root, encoding: 'utf8' });
  if (applicable.status !== 0) {
    throw new Error(`${name} 与现有构建副本冲突，已保留本地改动，请人工合并。\n${applicable.stderr ?? ''}`);
  }
  const result = spawnSync('git', [...baseArgs, path], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`应用 ${name} 失败，停止同步。`);
  console.log('Applied ' + name);
}
for (const name of ['dopame-window.tsx', 'native-styles.ts', 'dopame-actions.tsx', 'dopame-kitchen-tools.tsx', 'kitchen-planning.ts']) {
  cpSync(resolve(root, 'src', name), resolve(source, 'apps/web/components', name));
}
cpSync(resolve(root, 'src/parser-transport.ts'), resolve(source, 'packages/shared-server/src/parser-transport.ts'));
cpSync(resolve(root, 'src/native-auth-navigation.ts'), resolve(source, 'apps/web/lib/native-auth-navigation.ts'));
cpSync(resolve(root, 'src/use-dopame-actions.ts'), resolve(source, 'packages/shared-react/src/native-actions.ts'));
cpSync(resolve(root, 'src/assets/timer-done.wav'), resolve(source, 'apps/web/public/sounds/timer-done.wav'));
console.log('构建副本已同步。依赖声明有变化时，请在 .work/upstream 执行 bun install --ignore-scripts 后再构建。');
