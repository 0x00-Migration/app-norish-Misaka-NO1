import { test, expect } from 'acdev/test';
import { runCoreWorkflow } from './core-workflow';

test('offline registration, sign-in, manual recipe and Wednesday groceries', async fixtures => {
  await runCoreWorkflow({ ...fixtures, expect });
}, { timeout: 180000 });
