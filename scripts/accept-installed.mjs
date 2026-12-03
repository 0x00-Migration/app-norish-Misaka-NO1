import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { runCoreWorkflow } from '../e2e/core-workflow.ts';

if (process.env.NORISH_INSTALLED_ACCEPTANCE !== '1') {
  throw new Error('仅在专用验收账号设置 NORISH_INSTALLED_ACCEPTANCE=1 后运行，勿使用日常账号。');
}
const home = process.env.HOME;
const data = process.env.XDG_DATA_HOME || join(home, '.local/share');
const packagePath = join(data, 'acde/packages/norish-dopame');
const manifest = JSON.parse(readFileSync(join(packagePath, 'package.json'), 'utf8'));
if (!manifest.acde?.apps?.some(app => app.id === 'norish')) throw new Error('未安装 Norish 包。');
const driver = process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js';
const { Acde, expect } = await import(driver);
const harness = resolve(process.env.NORISH_INSTALLED_HARNESS || join(home, 'harness'));
const evidence = process.env.NORISH_EVIDENCE_DIR || join(home, 'evidence');
mkdirSync(harness, { recursive: true });
mkdirSync(evidence, { recursive: true });
process.env.NORISH_EVIDENCE_DIR = evidence;
const acde = await Acde.launch({
  dirs: [process.env.DOPAME_PACKAGE || '/usr/share/acde/packages/dopame'],
  cwd: harness, headless: true, force: true, env: { ...process.env, ACDE_PATH: '' },
});
try {
  const app = await acde.open('norish');
  await app.fill();
  // A repeated validation may reuse only this dedicated test account's previous cookie.
  const account = app.getByRole('button', { name: 'Offline Acceptance', exact: true });
  const signUp = app.getByRole('link', { name: 'Sign up', exact: true });
  const ready = Date.now() + 30000;
  while (!(await signUp.isVisible()) && !(await account.isVisible())) {
    if (Date.now() > ready) throw new Error('Installed application did not show authentication or library: ' + JSON.stringify(await app.evaluate('({ url: location.href, text: document.body.innerText.slice(0, 2000) })')));
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (await account.isVisible()) {
    const signOut = app.getByRole('menuitem', { name: 'Sign out', exact: true });
    for (let attempt = 0; attempt < 8 && !(await signOut.isVisible()); attempt++) {
      await account.click();
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    await signOut.click();
  }
  try {
    await runCoreWorkflow({ app, acde, expect });
  } catch (error) {
    console.error(await app.evaluate('({ url: location.href, text: document.body.innerText.slice(0, 2000) })'));
    throw error;
  }
  const result = JSON.parse(readFileSync(join(evidence, 'codex-offline-core.json'), 'utf8'));
  Object.assign(result, { installedPackage: true, packagePath, appProjectInLaunch: false });
  writeFileSync(join(evidence, 'codex-installed-core.json'), JSON.stringify(result, null, 2));
  for (const row of (await acde.windows()).filter(row => row.app === 'norish').slice(1)) {
    await acde.window({ id: row.id }).close();
  }
  const window = acde.window({ id: (await acde.windows()).find(row => row.app === 'norish').id });
  const decodedAudio = await window.evaluate(`(async () => {
    const response = await fetch('/sounds/timer-done.wav');
    if (!response.ok) throw new Error('Timer WAV missing: ' + response.status);
    const context = new AudioContext();
    try {
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      return { duration: buffer.duration, sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels };
    } finally { await context.close(); }
  })()`);
  if (decodedAudio.duration <= 0 || decodedAudio.channels < 1) throw new Error('Timer audio was not decoded');
  writeFileSync(join(evidence, 'codex-media-decode.json'), JSON.stringify({ time: new Date().toISOString(), decodedAudio }, null, 2));
  if (process.env.NORISH_INSTALLED_EXTRAS === '1') {
    const run = promisify(execFile);
    for (const script of ['accept-actions.mjs', 'accept-kitchen-tools.mjs']) {
      const result = await run(process.execPath, [resolve(import.meta.dirname, script)], {
        cwd: evidence, env: { ...process.env, NORISH_PROJECT: harness, ACDEV_DRIVER: driver, ACDEV_GUEST_CLI: process.env.ACDEV_GUEST_CLI || '/opt/acdev/matched-tools/bin/acdev' }, timeout: 120000,
      });
      console.log(result.stdout.trim());
      const name = script === 'accept-actions.mjs' ? 'codex-actions.json' : 'codex-kitchen-tools.json';
      copyFileSync(join(harness, 'evidence', name), join(evidence, `installed-${name}`));
    }
  }
  console.log(JSON.stringify({ installedCorePassed: true, timerAudioDecoded: true, evidence }));
} catch (error) {
  console.error(error);
  const lines = acde.logs?.tail(10000).lines ?? [];
  writeFileSync(join(evidence, 'installed-failure.log'), lines.map(row => row.text).join('\n'));
  process.exitCode = 1;
} finally {
  await acde.close();
}
