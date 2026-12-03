import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
process.chdir(process.env.NORISH_PROJECT || '/opt/acdev/norish');
const cli = process.env.ACDEV_GUEST_CLI || '/opt/acdev/guest-cli-matched.sh';
const calls = [];
function call(name, args, expectedError) {
  const result = spawnSync(cli, ['action', 'norish', name, JSON.stringify(args)], { encoding: 'utf8', timeout: 30000 });
  if (result.error) throw result.error;
  let answer;
  try { answer = JSON.parse(result.stdout); } catch { throw new Error(`${name}: invalid answer ${result.stderr}`); }
  calls.push({ name, args, answer, exitCode: result.status });
  if (expectedError) {
    if (answer.error?.code !== expectedError || result.status === 0) throw new Error(`${name}: expected ${expectedError}`);
  } else if (!answer.ok || result.status !== 0) throw new Error(`${name}: ${JSON.stringify(answer)}`);
  return answer.output;
}
try {
  const name = `Dopame 动作验收 ${new Date().toISOString()}`;
  const created = call('create_recipe', { name, servings: 2, ingredients: [{ name: '胡萝卜', amount: 200, unit: 'g' }, { name: '大米', amount: 100, unit: 'g' }], steps: ['清洗并切好胡萝卜。', '与大米一起煮熟。'] });
  const search = call('search_recipes', { search: name });
  if (!search.recipes.some(recipe => recipe.id === created.recipeId)) throw new Error('Created recipe not returned by search');
  call('plan_recipe', { recipeId: created.recipeId, date: '2026-12-03', slot: 'Dinner' });
  const groceries = call('recipe_to_groceries', { recipeId: created.recipeId, servings: 4 });
  const list = call('list_groceries', {});
  const carrot = list.groceries.find(item => groceries.ids.includes(item.id) && item.name?.includes('胡萝卜'));
  if (!carrot || Number(carrot.amount) !== 400) throw new Error('Scaled carrot grocery missing or amount not 400');
  call('set_grocery_done', { groceryId: carrot.id, isDone: true });
  if (!call('list_groceries', {}).groceries.some(item => item.id === carrot.id && item.isDone)) throw new Error('Grocery did not become checked');
  call('set_grocery_done', { groceryId: carrot.id, isDone: false });
  if (call('list_groceries', {}).groceries.find(item => item.id === carrot.id)?.isDone !== false) throw new Error('Grocery did not return to unchecked');
  call('plan_recipe', { recipeId: created.recipeId, date: '2026-02-30', slot: 'Dinner' }, 'BAD_REQUEST');
  call('set_grocery_done', { groceryId: 'invalid', isDone: true }, 'BAD_REQUEST');
  call('create_recipe', { name: ' ', ingredients: [], steps: [] }, 'BAD_REQUEST');
  const evidence = { time: new Date().toISOString(), recipeId: created.recipeId, recipeName: name, nativeDeveloperActionCalls: true, actualBossAcceptance: false, calls };
  mkdirSync('evidence', { recursive: true });
  writeFileSync('evidence/codex-actions.json', JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({ passed: true, recipeId: created.recipeId, actionCalls: calls.length, actualBossAcceptance: false }));
} catch (error) {
  mkdirSync('evidence', { recursive: true });
  writeFileSync('evidence/codex-actions-failure.json', JSON.stringify({ time: new Date().toISOString(), error: String(error), calls }, null, 2));
  console.error(error);
  process.exit(1);
}
