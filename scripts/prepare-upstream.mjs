import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const upstream = process.env.NORISH_UPSTREAM_DIR || resolve(root, 'upstream');
const revision = execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (revision !== '0f147fe5cff3b49b763a602da36fcc0d935387e0') {
  throw new Error('上游版本不符，请执行 git submodule update --init');
}
const target = resolve(root, '.work/upstream');
if (existsSync(target)) {
  throw new Error('.work/upstream 已存在，请先核对其中的构建改动，再另行清理。');
}
mkdirSync(resolve(root, '.work'), { recursive: true });
if (process.env.NORISH_UPSTREAM_DIR) {
  const archive = resolve(root, '.work/upstream-source.tar');
  mkdirSync(target);
  try {
    execFileSync('git', ['-C', upstream, 'archive', '--format=tar', `--output=${archive}`, revision]);
    execFileSync('tar', ['-xf', archive, '-C', target]);
  } finally {
    rmSync(archive, { force: true });
  }
} else {
  cpSync(upstream, target, {
    recursive: true,
    filter: path => !['.git', 'node_modules', '.next'].includes(path.split(/[\\/]/).pop()),
  });
}
for (const patch of readdirSync(resolve(root, 'patches')).filter(name => name.endsWith('.patch')).sort()) {
  execFileSync('git', ['apply', '--ignore-space-change', '--directory=.work/upstream', resolve(root, 'patches', patch)], {
    cwd: root, stdio: 'inherit',
  });
}
cpSync(resolve(root, 'src/dopame-window.tsx'), resolve(target, 'apps/web/components/dopame-window.tsx'));
cpSync(resolve(root, 'src/native-styles.ts'), resolve(target, 'apps/web/components/native-styles.ts'));
cpSync(resolve(root, 'src/native-auth-navigation.ts'), resolve(target, 'apps/web/lib/native-auth-navigation.ts'));
cpSync(resolve(root, 'src/dopame-actions.tsx'), resolve(target, 'apps/web/components/dopame-actions.tsx'));
cpSync(resolve(root, 'src/parser-transport.ts'), resolve(target, 'packages/shared-server/src/parser-transport.ts'));
cpSync(resolve(root, 'src/use-dopame-actions.ts'), resolve(target, 'packages/shared-react/src/native-actions.ts'));
cpSync(resolve(root, 'src/assets/timer-done.wav'), resolve(target, 'apps/web/public/sounds/timer-done.wav'));
for (const name of ['dopame-kitchen-tools.tsx', 'kitchen-planning.ts']) cpSync(resolve(root, 'src', name), resolve(target, 'apps/web/components', name));
console.log('已准备固定版本及迁移补丁：' + target);
