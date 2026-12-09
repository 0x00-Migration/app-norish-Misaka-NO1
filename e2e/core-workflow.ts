import type { Acde, AppWindow } from 'acdev/test';
type UiExpect = typeof import('acdev/test').expect;
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function runCoreWorkflow({ app: fixtureApp, acde, expect }: { app: AppWindow | null; acde: Acde; expect: UiExpect }) {
  const windowCount = async (count: number) => {
    const deadline = Date.now() + 15000;
    while ((await acde.windows()).filter(row => row.app === 'norish').length !== count) {
      if (Date.now() > deadline) throw new Error('Expected ' + count + ' Norish windows');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  };
  let app = fixtureApp ?? await acde.open('norish');
  await app.fill();
  const userName = 'Offline Acceptance';
  const waitForSignedInWindow = async (window: AppWindow) => {
    const account = window.getByRole('button', { name: 'Open user menu', exact: true });
    const deadline = Date.now() + 75_000;
    while (Date.now() < deadline) {
      try {
        if (await account.isVisible()) return;
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes('the page went away')) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    await expect(account).toBeVisible({ timeout: 1000 });
  };
  const email = `offline-${Date.now()}@example.test`;
  const password = randomBytes(18).toString('base64url');
  const wednesday = new Date();
  wednesday.setDate(wednesday.getDate() + 3 - (wednesday.getDay() || 7));
  const plannedDate = [wednesday.getFullYear(), String(wednesday.getMonth() + 1).padStart(2, '0'), String(wednesday.getDate()).padStart(2, '0')].join('-');
  const recipeName = `番茄炒蛋（离线验收）${Date.now()}`;
  const openGroceries = async (window: AppWindow) => {
    const heading = window.getByRole('heading', { name: 'Groceries', exact: true });
    for (let attempt = 0; attempt < 8; attempt++) {
      await window.getByRole('link', { name: 'Groceries', exact: true }).click();
      if (await heading.isVisible()) return;
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    await expect(heading).toBeVisible({ timeout: 10000 });
  };
  await app.getByRole('link', { name: 'Sign up', exact: true }).waitFor({ timeout: 30000 });
  console.log('CORE_STEP signup');
  await app.getByRole('link', { name: 'Sign up', exact: true }).click();
  const createAccount = app.getByRole('button', { name: 'Create account', exact: true });
  for (let attempt = 0; attempt < 5; attempt++) {
    await app.getByLabel('Name', { exact: true }).fill(userName);
    await app.getByLabel('Email', { exact: true }).fill(email);
    await app.getByLabel('Password', { exact: true }).fill(password);
    await app.getByLabel('Confirm password', { exact: true }).fill(password);
    // If the first input arrived before hydration, wait for the controlled form to accept it.
    if (await expect(createAccount).toBeEnabled({ timeout: 1000 }).then(() => true, () => false)) break;
  }
  await createAccount.click();
  await expect(app.getByRole('heading', { name: 'Your library', exact: true })).toBeVisible({ timeout: 20000 });
  const openUserMenu = async () => {
    const trigger = app.getByRole('button', { name: 'Open user menu', exact: true });
    const menu = app.getByRole('menu', { name: 'User menu', exact: true });
    for (let attempt = 0; attempt < 5; attempt++) {
      await trigger.click();
      // Allow the portal to mount before another click can toggle it closed.
      if (await menu.waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) return;
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    await expect(menu).toBeVisible({ timeout: 5000 });
  };
  await openUserMenu();
  console.log('CORE_STEP signout-signin');
  await app.getByRole('menuitem', { name: 'Sign out', exact: true }).click();
  await app.getByLabel('Email', { exact: true }).fill(email);
  await app.getByLabel('Password', { exact: true }).fill(password);
  await app.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(app.getByRole('heading', { name: 'Your library', exact: true })).toBeVisible({ timeout: 20000 });
  await openUserMenu();
  console.log('CORE_STEP create-recipe');
  await app.getByRole('menuitem', { name: /^New recipe/ }).click();
  await app.getByLabel('Recipe Name', { exact: true }).fill(recipeName);
  await app.getByRole('textbox', { name: 'Description', exact: true }).fill('断网手动录入的验收菜谱');
  await app.getByRole('textbox', { name: 'Ingredients: 1', exact: true }).fill('200 g 番茄');
  await app.getByRole('textbox', { name: 'Ingredients: 2', exact: true }).fill('3 个 鸡蛋');
  await app.getByRole('textbox', { name: 'Step 1', exact: true }).fill('清洗番茄并切片。');
  await app.getByRole('textbox', { name: 'Step 2', exact: true }).fill('加入鸡蛋炒熟。');
  await app.getByRole('textbox', { name: 'Notes', exact: true }).fill('断网条件下填写并保存。');
  await app.getByRole('form').getByRole('button', { name: /^Create recipe$/i }).first().click();
  await expect(app.getByRole('heading', { name: recipeName, exact: true })).toBeVisible({ timeout: 20000 });
  await app.getByRole('link', { name: 'Calendar', exact: true }).click();
  console.log('CORE_STEP calendar-groceries');
  await app.getByRole('button', { name: new RegExp(`^Add to .* ${wednesday.getDate()}$`) }).click();
  await app.getByRole('menuitem', { name: 'Dinner', exact: true }).click();
  await app.getByRole('textbox', { name: 'Search recipes or add a note', exact: true }).fill(recipeName);
  await app.getByRole('button', { name: new RegExp(`^${recipeName}`) }).click();
  const groceries = app.getByRole('dialog', { name: 'Add to Groceries', exact: true });
  await expect(groceries.getByRole('checkbox', { name: /番茄/ })).toBeVisible({ timeout: 10000 });
  await new Promise(resolve => setTimeout(resolve, 700));
  await groceries.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(groceries).toBeHidden();
  await openGroceries(app);
  await expect(app.getByRole('checkbox', { name: /番茄/ })).toBeVisible({ timeout: 15000 });
  await expect(app.getByRole('checkbox', { name: /鸡蛋/ })).toBeVisible();
  // Reopen after the final application window exits, retaining this test's private data.
  console.log('CORE_STEP reopen-persistence');
  await app.close();
  await windowCount(0);
  app = await acde.open('norish');
  await app.fill();
  await waitForSignedInWindow(app);
  await openGroceries(app);
  await expect(app.getByRole('checkbox', { name: /番茄/ })).toBeVisible({ timeout: 15000 });
  await expect(app.getByRole('checkbox', { name: /鸡蛋/ })).toBeVisible();
  await app.getByRole('link', { name: 'Calendar', exact: true }).click();
  await expect(app.getByRole('button', { name: new RegExp(`^${recipeName}`) })).toBeVisible({ timeout: 15000 });
  await app.getByRole('link', { name: 'Recipes', exact: true }).click();
  // The same saved recipe can appear in more than one library section.
  await app.getByRole('heading', { name: recipeName, exact: true }).first().click();
  await expect(app.getByRole('heading', { name: recipeName, exact: true, level: 1 })).toBeVisible({ timeout: 15000 });
  await expect(app.getByRole('button', { name: '1 清洗番茄并切片。', exact: true })).toBeVisible();
  await expect(app.getByRole('button', { name: '2 加入鸡蛋炒熟。', exact: true })).toBeVisible();
  await openGroceries(app);
  if (!(await app.getByRole('button', { name: /Open another window|打开另一个窗口/ }).isVisible())) {
    await app.getByRole('button', { name: /Norish tools|Norish 工具/ }).click();
  }
  await app.getByRole('button', { name: /Open another window|打开另一个窗口/ }).click();
  console.log('CORE_STEP two-window-sync');
  await windowCount(2);
  const rows = (await acde.windows()).filter(row => row.app === 'norish');
  const second = acde.window({ id: rows[1].id });
  // Pick both windows from the current inventory, independent of window id reuse after reopening.
  const first = acde.window({ id: rows[0].id });
  for (const window of [first, second]) {
    await window.focus();
    await waitForSignedInWindow(window);
    await window.fill();
    await openGroceries(window);
    await expect(window.getByRole('checkbox', { name: /番茄/ })).toBeVisible({ timeout: 15000 });
  }
  await first.focus();
  const forwardStart = Date.now();
  await first.getByRole('checkbox', { name: /番茄/ }).click();
  const completed = second.getByRole('button', { name: /^\d+ done$/, expanded: false });
  await expect(completed).toBeVisible({ timeout: 15000 });
  await second.focus();
  await completed.click();
  await expect(second.getByRole('checkbox', { name: /番茄/ })).toBeChecked();
  const forwardMs = Date.now() - forwardStart;
  const reverseStart = Date.now();
  await second.getByRole('checkbox', { name: /番茄/ }).click();
  await expect(first.getByRole('checkbox', { name: /番茄/, checked: false })).toBeVisible({ timeout: 15000 });
  const evidenceDir = process.env.NORISH_EVIDENCE_DIR || 'evidence';
  mkdirSync(evidenceDir, { recursive: true });
  writeFileSync(join(evidenceDir, 'codex-offline-core.json'), JSON.stringify({
    time: new Date().toISOString(), isolatedTestHome: true, semanticUiOnly: true,
    registered: true, signedOutAndBackIn: true, manuallyCreated: true,
    plannedDate, slot: 'Dinner', groceriesGenerated: true,
    recipeName, reopenedWithSavedLoginRecipeCalendarAndGroceries: true,
    secondWindowSharedLogin: true, bidirectionalSync: true, forwardMs, reverseMs: Date.now() - reverseStart,
    manualReload: false, debugInjection: false,
    externalNetworkBlockedByRunner: process.env.NORISH_OFFLINE_ACCEPTANCE === '1',
  }, null, 2));
}
