import { mkdirSync, writeFileSync } from 'node:fs';
const { Acde } = await import(process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
process.chdir(process.env.NORISH_PROJECT || '/opt/acdev/norish');
const acde = await Acde.attach({ cwd: process.cwd() });
const row = (await acde.windows()).find(row => row.app === 'norish');
if (!row) throw new Error('Open Norish first');
const app = acde.window({ id: row.id });
const url = process.env.NORISH_ACCEPT_URL || 'https://www.bbcgoodfood.com/recipes/perfect-scrambled-eggs-recipe';
const titlePattern = new RegExp(process.env.NORISH_ACCEPT_TITLE || 'Perfect scrambled eggs', 'i');
await app.focus();
await app.getByRole('link', { name: 'Recipes', exact: true }).click();
await app.getByRole('textbox', { name: 'Search or add recipe...', exact: true }).fill(url);
const end = Date.now() + 120000;
while (await app.getByRole('heading', { name: titlePattern }).count() < 1) {
  if (Date.now() > end) throw new Error('Public URL import did not produce the recipe within 120 seconds');
  await new Promise(resolve => setTimeout(resolve, 500));
}
mkdirSync('evidence', { recursive: true });
writeFileSync('evidence/codex-url-import.json', JSON.stringify({ time: new Date().toISOString(), url, semanticUi: true, importedRecipeVisible: true }, null, 2));
console.log('Public URL import recipe appeared in the library');
process.exit(0);
