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
  const account = app.getByRole('button', { name: 'Open user menu', exact: true });
  const signUp = app.getByRole('link', { name: 'Sign up', exact: true });
  const ready = Date.now() + 75_000;
  let signedIn = false;
  for (;;) {
    try {
      signedIn = await account.isVisible();
      if (signedIn || await signUp.isVisible()) break;
    } catch (error) {
      // The native startup page hands off to the app in the same window.
      if (!(error instanceof Error) || !error.message.includes('the page went away')) throw error;
    }
    if (Date.now() > ready) throw new Error('Installed application did not show authentication or library: ' + JSON.stringify(await app.evaluate('({ url: location.href, text: document.body?.innerText?.slice(0, 2000) ?? null, ready: document.readyState })')));
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (signedIn) {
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
    console.error('Core workflow failed:', error);
    try {
      console.error(await app.evaluate('({ url: location.href, text: document.body?.innerText?.slice(0, 2000) ?? null, ready: document.readyState })'));
    } catch (diagnostic) {
      console.error('Page diagnostic unavailable:', String(diagnostic));
    }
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
    const actions = JSON.parse(readFileSync(join(evidence, 'installed-codex-actions.json'), 'utf8'));
    const groceryId = actions.calls.find(call => call.name === 'set_grocery_done' && call.args.isDone === true).args.groceryId;
    const firstId = (await acde.windows()).find(row => row.app === 'norish').id;
    const first = acde.window({ id: firstId });
    const openWindow = first.getByRole('button', { name: 'Open another window', exact: true });
    if (!(await openWindow.isVisible())) await first.getByRole('button', { name: 'Norish tools', exact: true }).click();
    await openWindow.click();
    const deadline = Date.now() + 10000;
    let windows;
    while ((windows = (await acde.windows()).filter(row => row.app === 'norish')).length < 2) {
      if (Date.now() > deadline) throw Error('Second action synchronization window did not open');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const second = acde.window({ id: windows.find(row => row.id !== firstId).id });
    await second.getByRole('link', { name: 'Groceries', exact: true }).waitFor({ timeout: 20000 });
    await second.fill();
    await second.getByRole('link', { name: 'Groceries', exact: true }).click();
    await expect(second.getByRole('checkbox', { name: '胡萝卜', exact: true })).toBeVisible({ timeout: 15000 });
    const states = [];
    for (const isDone of [true, false]) {
      await first.focus();
      const start = Date.now();
      const answer = await acde.action('norish', 'set_grocery_done', { groceryId, isDone });
      if (!answer.ok) throw Error('Native synchronization action failed');
      if (isDone) {
        const completed = second.getByRole('button', { name: /^\d+ done$/, expanded: false });
        await completed.waitFor({ timeout: 10000 });
        await second.focus();
        await completed.click();
        await expect(second.getByRole('checkbox', { name: '胡萝卜', exact: true })).toBeChecked();
      } else {
        await expect(second.getByRole('checkbox', { name: '胡萝卜', checked: false, exact: true })).toBeVisible({ timeout: 10000 });
      }
      states.push({ isDone, elapsedMs: Date.now() - start });
    }
    writeFileSync(join(evidence, 'codex-native-action-sync.json'), JSON.stringify({ time: new Date().toISOString(), passed: true, actualBossAcceptance: false, manualReload: false, states }, null, 2));
    await second.close();
  }
  if (process.env.NORISH_INSTALLED_UI === '1') {
    const result = await promisify(execFile)(process.execPath, [resolve(import.meta.dirname, 'accept-ui.mjs')], {
      cwd: harness, env: { ...process.env, NORISH_PROJECT: harness, ACDEV_DRIVER: driver }, timeout: 240000,
    });
    console.log(result.stdout.trim());
  }
  console.log(JSON.stringify({ installedCorePassed: true, timerAudioDecoded: true, evidence }));
} catch (error) {
  console.error(error);
  const lines = acde.logs?.tail(10000).lines ?? [];
  writeFileSync(join(evidence, 'installed-failure.log'), lines.map(row => row.text).join('\n'));
  process.exitCode = 1;
} finally {
  if (process.env.NORISH_INSTALLED_KEEP_OPEN !== '1') await acde.close();
}
