import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { Acde, expect } = await import(process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const cwd = process.env.NORISH_PROJECT;
if (!cwd || process.env.NORISH_INSTALLED_ACCEPTANCE !== '1') throw Error('Run inside the dedicated installed acceptance session');
const acde = await Acde.attach({ cwd });
const row = (await acde.windows()).find(row => row.app === 'norish');
if (!row) throw Error('Norish is not open');
const app = acde.window({ id: row.id });
const evidence = process.env.NORISH_EVIDENCE_DIR;
const output = join(evidence, 'ui');
mkdirSync(output, { recursive: true });
const core = JSON.parse(readFileSync(join(evidence, 'codex-installed-core.json'), 'utf8'));
const shots = [];
let reference;
function resize(width) {
  // The desktop's resize action measures the frame; its title bar is 32px.
  const result = spawnSync('/opt/acdev/matched-tools/bin/acdev', ['act', reference, 'resize', width + 'x672'], { cwd, env: process.env, encoding: 'utf8', timeout: 10000 });
  if (result.status !== 0) throw Error('Resize failed: ' + result.stderr);
}
async function capture(name) {
  await app.focus();
  await new Promise(resolve => setTimeout(resolve, 400));
  const geometry = await app.evaluate(`({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,theme:document.documentElement.className,url:location.pathname})`);
  const result = spawnSync(process.env.ACDEV_GUEST_CLI || '/opt/acdev/matched-tools/bin/acdev', ['shot', 'norish', '-o', join(output, name + '.png')], { cwd, env: process.env, encoding: 'utf8', timeout: 20000 });
  if (result.status !== 0) throw Error('Screenshot failed: ' + result.stderr);
  shots.push({ name, ...geometry });
  console.log('Captured ' + name);
}
async function navigate(name, heading) {
  await app.focus();
  // The original navbar intentionally hides while scrolling down a recipe.
  const link = app.getByRole('link', { name, exact: true });
  for (let i = 0; i < 12 && !(await link.isVisible()); i++) {
    await app.getByRole('main').scroll(-800);
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  await link.click();
  if (heading) await expect(app.getByRole('heading', { name: heading, exact: true })).toBeVisible({ timeout: 15000 });
}
async function setScheme(scheme) {
  await acde.emulate({ colorScheme: scheme });
  for (let attempt = 0; attempt < 4; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 400));
    if (await app.evaluate(`document.documentElement.classList.contains('${scheme}')`)) {
      const menu = app.getByRole('menu', { name: 'User menu', exact: true });
      if (await menu.isVisible()) await menu.press('Escape');
      return;
    }
    const theme = app.getByRole('menuitem', { name: /^Theme/ });
    for (let i = 0; i < 5 && !(await theme.isVisible()); i++) {
      await app.getByRole('button', { name: 'Offline Acceptance', exact: true }).click();
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    await theme.click();
  }
  throw Error('Application theme did not become ' + scheme);
}
try {
  await app.focus();
  const inventory = spawnSync('/opt/acdev/matched-tools/bin/acdev', ['inspect', '--all'], { cwd, env: process.env, encoding: 'utf8' });
  const windowLine = inventory.stdout.split('\n').find(line => line.includes('[app=norish]'));
  reference = windowLine?.match(/\[w\d+\]/)?.[0].slice(1, -1);
  if (!reference) throw Error('Could not identify Norish window');
  const restore = spawnSync('/opt/acdev/matched-tools/bin/acdev', ['act', reference, 'restore'], { cwd, env: process.env, encoding: 'utf8' });
  if (restore.status !== 0) throw Error('Could not restore window: ' + restore.stderr);
  const move = spawnSync('/opt/acdev/matched-tools/bin/acdev', ['act', reference, 'move', '40,40'], { cwd, env: process.env, encoding: 'utf8' });
  if (move.status !== 0) throw Error('Could not place window within desktop work area');
  const expandedTools = app.getByRole('button', { name: 'Norish tools', exact: true, expanded: true });
  if (await expandedTools.isVisible()) await expandedTools.click();
  for (const scheme of ['light', 'dark']) {
    await setScheme(scheme);
    for (const width of [1100, 480]) {
      resize(width);
      const label = scheme + '-' + width;
      await navigate('Recipes', 'Your library');
      await capture(label + '-library');
      await app.focus();
      await app.getByRole('heading', { name: core.recipeName, exact: true }).click();
      await expect(app.getByRole('heading', { name: core.recipeName, exact: true, level: 1 })).toBeVisible({ timeout: 15000 });
      await capture(label + '-recipe');
      await app.getByRole('button', { name: 'Add', exact: true }).click();
      const groceries = app.getByRole('dialog', { name: 'Add to Groceries', exact: true });
      await expect(groceries).toBeVisible({ timeout: 10000 });
      await capture(label + '-grocery-panel');
      await groceries.getByRole('button', { name: 'Close panel', exact: true }).click();
      await expect(groceries).toBeHidden();
      await navigate('Calendar');
      await expect(app.getByRole('button', { name: new RegExp('^' + core.recipeName) })).toBeVisible({ timeout: 15000 });
      await capture(label + '-calendar');
      await navigate('Groceries', 'Groceries');
      await capture(label + '-groceries');
      if (!(await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).isVisible())) await app.getByRole('button', { name: 'Norish tools', exact: true }).click();
  await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).click();
      await capture(label + '-planning');
      if (width === 480) {
        await app.getByRole('combobox', { name: 'Planning tool', exact: true }).selectOption('burners');
        await app.getByRole('textbox', { name: 'Tasks and durations (one per line: task | minutes)', exact: true }).fill('Rice | 20\nEggs | 8\nVegetables | 5');
        await app.getByRole('spinbutton', { name: 'Available burners', exact: true }).fill('2');
        await app.getByRole('button', { name: 'Generate plan', exact: true }).click();
        const result = await app.getByRole('textbox', { name: 'Planning result', exact: true }).value();
        if (!result.includes('20 minutes elapsed')) throw Error('Narrow planning form did not generate a result');
        await capture(label + '-planning-result');
      }
      await app.getByRole('button', { name: 'Kitchen planning tools', exact: true }).click();
      await app.getByRole('button', { name: 'Norish tools', exact: true }).click();
    }
  }
  await setScheme('light');
  resize(1100);
  await navigate('Recipes', 'Your library');
  const search = app.getByRole('textbox', { name: 'Search or add recipe...', exact: true });
  await search.fill('NoMatchingRecipeForVisualAudit');
  await new Promise(resolve => setTimeout(resolve, 800));
  await capture('light-1100-empty-search');
  await search.fill('');
  const user = app.getByRole('button', { name: 'Offline Acceptance', exact: true });
  const newRecipe = app.getByRole('menuitem', { name: /^New recipe/ });
  for (let i = 0; i < 5 && !(await newRecipe.isVisible()); i++) {
    await user.click();
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  await newRecipe.click();
  await expect(app.getByLabel('Recipe Name', { exact: true })).toBeVisible();
  await capture('light-1100-editor');
  await app.getByRole('form').getByRole('button', { name: /^Create recipe$/i }).first().click();
  const validation = app.getByText('Recipe name is required', { exact: true });
  await validation.click();
  await expect(validation).toBeVisible();
  await capture('light-1100-editor-validation');
  resize(480);
  await validation.click();
  await capture('light-480-editor-validation');
  writeFileSync(join(evidence, 'codex-ui-audit.json'), JSON.stringify({ time: new Date().toISOString(), source: process.env.NORISH_ARTIFACT_SOURCE || 'local-candidate', semanticInteractions: true, screenshotsRequireVisualReview: true, shots }, null, 2));
  console.log(JSON.stringify({ uiAuditCaptured: shots.length }));
  process.exit(0);
} finally {
  // Attached sessions belong to the parent installed-package runner.
}
