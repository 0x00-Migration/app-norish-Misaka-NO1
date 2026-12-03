import { Acde } from '/opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

process.chdir('/opt/acdev/norish');
const acde = await Acde.attach({ cwd: process.cwd() });

const outDir = '/tmp/p0-sync-verify';
fs.mkdirSync(outDir, { recursive: true, mode: 0o777 });
fs.chmodSync(outDir, 0o777);

function cli(...args) {
  return execFileSync('/opt/acdev/guest-cli-matched.sh', args, { encoding: 'utf8' });
}

try {
  const rows = (await acde.windows()).filter((w) => w.app === 'norish');
  if (rows.length < 2) throw new Error('Expected 2 norish windows, got ' + rows.length);

  // Determine which window is norish#1 (targeted by eval('norish', ...))
  // First reload eval target to '/' and see which window updated
  const firstHref = await acde.evaluate('norish', 'location.href');
  console.log('eval(norish) href:', firstHref, 'windows:', rows.map((r) => ({ id: r.id, ref: r.ref, focus: r.focus })));

  // Pick visible window A (older id, which eval('norish') targets) and window B (newer id, on /groceries)
  const sorted = [...rows].sort((a, b) => a.id - b.id);
  const metaA = sorted[0];
  const metaB = sorted[1];
  const winA = acde.window({ id: metaA.id });
  const winB = acde.window({ id: metaB.id });

  // Reset winA to '/' cleanly, disable document.startViewTransition, then click Groceries
  await winA.focus();
  await acde.evaluate('norish', 'location.assign("/")');
  await new Promise((r) => setTimeout(r, 2500));
  await acde.evaluate('norish', `(() => {
    Object.defineProperty(document, 'startViewTransition', {
      value: undefined,
      configurable: true,
      writable: true,
    });
  })()`);

  await winA.getByRole('link', { name: 'Groceries', exact: true }).click();
  await winA.getByRole('heading', { name: 'Groceries', exact: true }).waitFor({ timeout: 8000 });

  // Ensure initial state is unchecked (in case '1 done' is collapsed from previous run)
  const doneBtnInit = winA.getByRole('button', { name: '1 done', exact: true });
  if (await doneBtnInit.states().then(() => true).catch(() => false)) {
    await doneBtnInit.click();
    await winA.getByRole('checkbox', { name: '个 鸡蛋', exact: true }).click();
    await new Promise((r) => setTimeout(r, 800));
  }

  const cbA = winA.getByRole('checkbox', { name: '个 鸡蛋', exact: true });
  await cbA.waitFor({ timeout: 8000 });

  const stateA = await acde.evaluate('norish', `({
    href: location.href,
    opacity: getComputedStyle(document.documentElement).opacity,
    pointerEvents: getComputedStyle(document.documentElement).pointerEvents,
    htmlStyle: document.documentElement.getAttribute('style'),
  })`);
  console.log('winA after disabling startViewTransition + SPA click:', stateA);

  cli('shot', 'norish', '-o', `${outDir}/01-winA-groceries-visible.png`);
  cli('screen', '-o', `${outDir}/02-screen-before-check.png`);

  // Verify winB has live Groceries DOM underneath [transparent]
  const treeB0 = cli('inspect', '--window', metaB.ref, '--all', '--offscreen');
  fs.writeFileSync(`${outDir}/winB-inspect-before.txt`, treeB0);
  const hasEggB0 = treeB0.includes('checkbox "个 鸡蛋"');
  console.log('winB has live checkbox DOM before click:', hasEggB0, 'winA cb states:', await cbA.states());

  // Click checkbox in winA (check '个 鸡蛋') -> observe winB DOM update via SSE without reload
  await winA.focus();
  await cbA.click();
  const t0 = Date.now();
  let syncedCheck = false;
  let treeB1 = '';
  while (Date.now() - t0 < 8000) {
    treeB1 = cli('inspect', '--window', metaB.ref, '--all', '--offscreen');
    if (treeB1.includes('Unsorted 1 item') && treeB1.includes('1 done')) {
      syncedCheck = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  const checkMs = Date.now() - t0;
  fs.writeFileSync(`${outDir}/winB-inspect-after-check.txt`, treeB1);
  console.log(`A->B check sync (without reloading winB): synced=${syncedCheck}, elapsedMs=${checkMs}`);
  cli('shot', 'norish', '-o', `${outDir}/03-winA-after-check.png`);

  // Expand '1 done' in winA and uncheck '个 鸡蛋' (restoring original state) -> observe winB DOM revert without reload
  await winA.getByRole('button', { name: '1 done', exact: true }).click();
  await cbA.waitFor({ timeout: 5000 });
  await cbA.click();
  const t1 = Date.now();
  let syncedUncheck = false;
  let treeB2 = '';
  while (Date.now() - t1 < 8000) {
    treeB2 = cli('inspect', '--window', metaB.ref, '--all', '--offscreen');
    if (treeB2.includes('Unsorted 2 items') && treeB2.includes('checkbox "个 鸡蛋"')) {
      syncedUncheck = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  const uncheckMs = Date.now() - t1;
  fs.writeFileSync(`${outDir}/winB-inspect-after-uncheck.txt`, treeB2);
  console.log(`A->B uncheck sync (restored, without reloading winB): synced=${syncedUncheck}, elapsedMs=${uncheckMs}, winA=${JSON.stringify(await cbA.states())}`);
  cli('shot', 'norish', '-o', `${outDir}/04-winA-after-uncheck.png`);
  cli('screen', '-o', `${outDir}/05-screen.png`);
} catch (e) {
  console.error('ERR:', e?.message || String(e));
  process.exitCode = 1;
}
process.exit(process.exitCode || 0);
