import { mkdirSync, writeFileSync } from 'node:fs';

const driver = process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js';
const { Acde } = await import(driver);
const cwd = process.env.NORISH_PROJECT || '/opt/acdev/norish';
process.chdir(cwd);
const itemName = new RegExp(process.env.NORISH_SYNC_ITEM || '鸡蛋');
const output = process.env.NORISH_SYNC_EVIDENCE || 'evidence/codex-two-window-sync.json';
const acde = await Acde.attach({ cwd });
const deadline = async (check, message, timeout = 15000) => {
  const end = Date.now() + timeout;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(message);
    await new Promise(resolve => setTimeout(resolve, 150));
  }
};
let rows;
async function showItem(app) {
  if (await app.getByRole('checkbox', { name: itemName }).count() === 1) return;
  const completed = app.getByRole('button', { name: /^\d+ done$/, expanded: false });
  if (await completed.count() === 1) await completed.click();
}
async function waitState(app, checked) {
  await deadline(async () => {
    await showItem(app);
    return await app.getByRole('checkbox', { name: itemName, checked }).count() === 1;
  }, 'Remote checkbox did not synchronize');
}
try {
  rows = (await acde.windows()).filter(row => row.app === 'norish');
  if (!rows.length) { await acde.open('norish'); rows = (await acde.windows()).filter(row => row.app === 'norish'); }
  if (rows.length === 1) {
    const app = acde.window({ id: rows[0].id });
    await app.getByRole('button', { name: /Open another window|打开另一个窗口/ }).click();
    await deadline(async () => (await acde.windows()).filter(row => row.app === 'norish').length === 2, 'Second window did not open');
  }
  rows = (await acde.windows()).filter(row => row.app === 'norish').sort((a, b) => a.id - b.id);
  if (rows.length !== 2) throw new Error('Expected exactly two Norish windows');
  const windows = rows.map(row => acde.window({ id: row.id }));
  for (const app of windows) {
    await app.focus();
    await app.getByRole('link', { name: 'Groceries', exact: true }).click();
    await app.getByRole('heading', { name: 'Groceries', exact: true }).waitFor({ timeout: 15000 });
    await deadline(async () => { await showItem(app); return await app.getByRole('checkbox', { name: itemName }).count() === 1; }, 'Named grocery item not visible');
  }
  const [a, b] = windows;
  const initial = await a.getByRole('checkbox', { name: itemName, checked: true }).count() === 1;
  await waitState(b, initial);
  await a.focus();
  const forwardStart = Date.now();
  await a.getByRole('checkbox', { name: itemName }).click();
  await waitState(b, !initial);
  const forwardMs = Date.now() - forwardStart;
  await b.focus();
  const reverseStart = Date.now();
  await b.getByRole('checkbox', { name: itemName }).click();
  await waitState(a, initial);
  const reverseMs = Date.now() - reverseStart;
  const result = { time: new Date().toISOString(), windows: rows.map(row => row.id), item: itemName.source, initial, forward: true, reverse: true, forwardMs, reverseMs, manualReload: false, debugInjection: false };
  mkdirSync('evidence', { recursive: true });
  writeFileSync(output, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}
