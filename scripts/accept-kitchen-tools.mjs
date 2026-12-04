import { mkdirSync, writeFileSync } from 'node:fs';
const { Acde } = await import(process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
process.chdir(process.env.NORISH_PROJECT || '/opt/acdev/norish');
const acde = await Acde.attach({ cwd: process.cwd() });
const row = (await acde.windows()).find(row => row.app === 'norish');
if (!row) throw new Error('Open Norish first');
const app = acde.window({ id: row.id });
const results = {};
async function generate(name, assertions) {
  await app.getByRole('button', { name: 'Generate plan', exact: true }).click();
  const output = app.getByRole('textbox', { name: 'Planning result', exact: true });
  await output.waitFor();
  const value = await output.value();
  for (const assertion of assertions) if (!assertion.test(value)) throw new Error(`${name}: unexpected result ${value}`);
  results[name] = value;
}
try {
  await app.focus();
  if (!(await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).isVisible())) await app.getByRole('button', { name: 'Norish tools', exact: true }).click();
  await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).click();
  const choose = app.getByRole('combobox', { name: 'Planning tool', exact: true });
  const tasks = 'Rice | 20\nEggs | 8\nVegetables | 5';
  await app.getByRole('textbox', { name: 'Tasks and durations (one per line: task | minutes)', exact: true }).fill(tasks);
  await app.getByRole('spinbutton', { name: 'Available burners', exact: true }).fill('2');
  await generate('burners', [/20 minutes elapsed/, /33 minutes sequentially/, /Burner 2.*8–13: Vegetables/]);
  await choose.selectOption('prep');
  await app.getByLabel('Planning start date', { exact: true }).fill('2026-12-03');
  await app.getByRole('textbox', { name: 'Prep plan (dish | meal date | storage days)', exact: true }).fill('Curry | 2026-12-06 | 2');
  await generate('prep', [/2026-12-04: start preparing Curry/, /meal 2026-12-06/]);
  await app.getByLabel('Planning start date', { exact: true }).fill('2026-12-05');
  await generate('prepBounded', [/2026-12-05: start preparing Curry/, /meal 2026-12-06/]);
  await choose.selectOption('budget');
  await app.getByRole('textbox', { name: 'Budget', exact: true }).fill('40');
  await app.getByRole('textbox', { name: 'Menu A (dish | estimated cost)', exact: true }).fill('Eggs | 12.50\nFish | 30.00');
  await app.getByRole('textbox', { name: 'Menu B (dish | estimated cost)', exact: true }).fill('Curry | 25.00\nVegetables | 8.00');
  await generate('budget', [/42\.50/, /33\.00/, /2\.50 over budget/, /7\.00 remaining/, /9\.50/]);
  await choose.selectOption('people');
  await app.getByRole('textbox', { name: 'Household members (name | available minutes)', exact: true }).fill('Alex | 20\nSam | 15');
  await generate('people', [/Alex \(20\/20 min\)/, /Sam \(13\/15 min\)/, /All tasks assigned/]);
  await app.getByRole('textbox', { name: 'Household members (name | available minutes)', exact: true }).fill('Alex | 5\nSam | 5');
  await generate('peopleCapacity', [/Unassigned/, /Rice: 20 min/, /Eggs: 8 min/]);
  mkdirSync('evidence', { recursive: true });
  writeFileSync('evidence/codex-kitchen-tools.json', JSON.stringify({ time: new Date().toISOString(), semanticUiOnly: true, results }, null, 2));
  console.log(JSON.stringify({ passed: true, cases: Object.keys(results) }));
  await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).click();
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}
