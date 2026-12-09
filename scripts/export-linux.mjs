import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'linux' || process.arch !== 'x64') {
  throw new Error('请在完成构建和验收的 Linux x86_64 环境导出，以保留符号链接与执行位。');
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, '.acde');
const output = resolve(process.argv[2] || join(root, '.work/releases'));
const name = 'norish-dopame-linux-x64';
const documents = ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md',
  'docs/codex-validation-report.md', 'docs/codex-build-status.md', 'docs/codex-actions-handoff.md',
  'docs/codex-evidence/offline-core.json', 'docs/codex-evidence/installed-core.json', 'docs/codex-evidence/installed-actions.json',
  'docs/codex-evidence/installed-kitchen-tools.json', 'docs/codex-evidence/media-decode.json',
  'docs/codex-evidence/quality-gates.json', 'docs/codex-evidence/dopame-26.11-compat.json',
  'docs/codex-boss-123-status.md', 'docs/codex-evidence/boss-1.2.3.json',
  'docs/gemini/ces11-regression-report.md',
  'docs/gemini/validation-report-1.2.3-20261203.md',
  'docs/gemini/evidence/build-1.2.3.json', 'docs/gemini/evidence/installed-core-1.2.3.json',
  'docs/gemini/evidence/offline-core-1.2.3.json', 'docs/gemini/evidence/installed-actions-1.2.3.json',
  'docs/gemini/evidence/native-action-sync-1.2.3.json', 'docs/gemini/evidence/installed-kitchen-tools-1.2.3.json',
  'docs/gemini/evidence/media-decode-1.2.3.json', 'docs/gemini/evidence/ui-audit-1.2.3.json',
  'docs/gemini/evidence/ui-1.2.3',
  'docs/codex-delivery-checklist.md', 'docs/codex-final-delivery-review.md', 'patches/README.md', 'docs/codex-linux-delivery.md', 'docs/codex-linux-artifact.json',
  'docs/codex-shutdown-order-fix.md', 'docs/codex-evidence/final-shared-core-20261205',
  'docs/codex-auth-navigation-fix.md', 'docs/codex-evidence/auth-navigation-fix-20261205',
  'docs/codex-official-faq-alignment.md', 'docs/codex-date-input.md', 'docs/codex-native-ui-repro.md',
  'docs/codex-manual-confirmation.md', 'docs/codex-evidence/manual-confirmation-20261205',
  'docs/codex-auth-reboot.md', 'docs/codex-evidence/auth-reboot-20261205',
  'docs/codex-evidence/ci-95afbd3', 'docs/codex-evidence/ci-95afbd3-acceptance.json',
  'docs/gemini/auth-navigation-task.md', 'docs/gemini/auth-navigation-diagnosis.md',
  'docs/gemini/auth-navigation-review.md',
  'docs/gemini/evidence/auth-navigation/bounded-trials-95afbd3.json',
  'docs/gemini/evidence/auth-navigation/repro-trial8-redacted.log',
  'docs/gemini/evidence/auth-navigation/codex-environment-review.json'];
// Track the actual checkout producing this archive, separately from historical evidence.
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
if (!/^[0-9a-f]{40}$/.test(sourceCommit)) throw new Error('无法确定归档源码提交。');
const archive = join(output, `${name}.tar.gz`);
const manifest = JSON.parse(readFileSync(join(build, 'package.json'), 'utf8'));
if (!manifest.acde?.apps?.some(app => app.id === 'norish')) throw new Error('构建清单中缺少 Norish。');
for (const path of ['backend', 'web']) {
  if (!existsSync(join(build, path))) throw new Error(`构建缺少 ${path}。`);
}
mkdirSync(output, { recursive: true });
// Explicit entries exclude test results, test packages and development session state.
execFileSync('tar', ['-czf', archive, `--transform=flags=r;s,^,${name}/,`, '-C', build,
  'package.json', 'backend', 'web', '-C', root, ...documents],
{ stdio: 'inherit' });
const hash = createHash('sha256');
for await (const chunk of createReadStream(archive)) hash.update(chunk);
const sha256 = hash.digest('hex');
const metadata = {
  time: new Date().toISOString(), sourceCommit, file: `${name}.tar.gz`, bytes: statSync(archive).size,
  sha256, platform: 'linux', arch: 'x64', version: manifest.version,
  upstream: JSON.parse(readFileSync(join(root, 'runtime/target.json'), 'utf8')).upstream,
  frontendBuildId: readFileSync(join(build, 'backend/runtime/norish/apps/web/.next/BUILD_ID'), 'utf8').trim(),
  entries: ['package.json', 'backend', 'web', ...documents],
  note: 'Build output; see docs/codex-delivery-checklist.md. Bundled historical evidence applies only to its recorded source and archive, not automatically to this build.',
};
writeFileSync(join(output, `${name}.json`), JSON.stringify(metadata, null, 2) + '\n');
writeFileSync(join(output, `${name}.sha256`), `${sha256}  ${name}.tar.gz\n`);
console.log(JSON.stringify(metadata, null, 2));
