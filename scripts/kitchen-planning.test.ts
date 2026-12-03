import assert from 'node:assert/strict';
import test from 'node:test';
import { assignPrep, compareMenus, parseTasks, planBurners, planPrep } from '../src/kitchen-planning.ts';

test('burner schedules conserve every task and never overlap on a burner', () => {
  const tasks = 'Rice | 20\nSoup | 17\nEggs | 8\nVegetables | 5\nSauce | 3';
  for (let burners = 1; burners <= 8; burners++) {
    const result = planBurners(tasks, burners);
    assert.equal(result.schedule.length, 5);
    assert.equal(result.sequential, 53);
    assert.equal(result.elapsed, Math.max(...result.schedule.map(row => row.end)));
    for (let burner = 1; burner <= burners; burner++) {
      const rows = result.schedule.filter(row => row.burner === burner);
      for (let index = 1; index < rows.length; index++) assert.ok(rows[index].start >= rows[index - 1].end);
    }
  }
});

test('date-only prep calculations cross leap days and reject normalized invalid dates', () => {
  assert.deepEqual(planPrep('Dinner | 2028-03-01 | 1', '2028-02-28'), [
    { name: 'Dinner', prep: '2028-02-29', meal: '2028-03-01' },
  ]);
  assert.equal(planPrep('Dinner | 2026-12-06 | 365', '2026-12-03')[0].prep, '2026-12-03');
  for (const date of ['2026-02-29', '2026-04-31', '2026-13-01']) {
    assert.throws(() => planPrep(`Dinner | ${date} | 1`, '2026-01-01'));
  }
  assert.throws(() => planPrep('Dinner | 2026-12-02 | 1', '2026-12-03'));
});

test('budgets use exact cents, including maximum input sizes', () => {
  const result = compareMenus('A | 0.10\nB | 0.20', 'C | 0.30', '0.30');
  assert.equal(result.a, 30);
  assert.equal(result.savingWithB, 0);
  assert.equal(result.remainingA, 0);
  const maximum = Array.from({ length: 100 }, (_, index) => `${index} | 999999999.99`).join('\n');
  assert.equal(compareMenus(maximum, 'B | 0', '0').a, 9999999999900);
  for (const price of ['-1', '1.001', 'NaN', 'Infinity', '1e2']) assert.throws(() => compareMenus(`A | ${price}`, 'B | 0', '0'));
});

test('household assignments preserve capacity and report every leftover task', () => {
  const result = assignPrep('A | 5\nB | 4\nC | 3\nD | 3', 'Alex | 8\nSam | 7');
  const assigned = result.people.flatMap(person => person.tasks);
  assert.equal(assigned.length + result.unassigned.length, 4);
  assert.equal(new Set([...assigned, ...result.unassigned].map(task => task.order)).size, 4);
  for (const person of result.people) assert.ok(person.used <= person.capacity);
  // A heuristic may leave work even though a different packing fits; never lose it.
  assert.equal(result.unassigned.length, 1);
  assert.throws(() => assignPrep('A | 5', 'Alex | 8\nAlex | 7'));
});

test('malformed, fractional, excessive and empty task input is rejected', () => {
  for (const value of ['', 'A | -1', 'A | 0', 'A | 1.5', 'A | 1441', 'A | 1 | extra', ' | 5']) {
    assert.throws(() => parseTasks(value));
  }
  assert.throws(() => parseTasks(Array.from({ length: 101 }, () => 'A | 1').join('\n')));
  for (const burners of [0, 9, 1.5, Number.NaN]) assert.throws(() => planBurners('A | 1', burners));
});
