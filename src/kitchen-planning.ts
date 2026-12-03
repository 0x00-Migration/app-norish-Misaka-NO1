export type Task = { name: string; minutes: number; order: number };
const DAY = 86_400_000;

function rows(text: string) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length || lines.length > 100) throw new Error("Enter 1–100 rows.");
  return lines.map((line, index) => {
    const parts = line.split("|").map(part => part.trim());
    if (!parts[0] || parts[0].length > 100) throw new Error(`Row ${index + 1}: enter a name of 1–100 characters.`);
    return { parts, index };
  });
}
function positiveMinutes(value: string | undefined, row: number) {
  if (!value || !/^\d+$/.test(value)) throw new Error(`Row ${row + 1}: minutes must be a whole number.`);
  const number = Number(value);
  if (number < 1 || number > 1440) throw new Error(`Row ${row + 1}: minutes must be 1–1440.`);
  return number;
}
export function parseTasks(text: string): Task[] {
  return rows(text).map(({ parts, index }) => {
    if (parts.length !== 2) throw new Error(`Row ${index + 1}: use name | minutes.`);
    return { name: parts[0]!, minutes: positiveMinutes(parts[1], index), order: index };
  });
}

/** Independent jobs, one burner per job; longest jobs first is a heuristic, not an optimum. */
export function planBurners(text: string, burners: number) {
  if (!Number.isInteger(burners) || burners < 1 || burners > 8) throw new Error("Choose 1–8 burners.");
  const tasks = parseTasks(text).sort((a, b) => b.minutes - a.minutes || a.order - b.order);
  const loads = Array<number>(burners).fill(0);
  const schedule = tasks.map(task => {
    const burner = loads.indexOf(Math.min(...loads));
    const start = loads[burner]!;
    const end = start + task.minutes;
    loads[burner] = end;
    return { name: task.name, burner: burner + 1, start, end };
  }).sort((a, b) => a.start - b.start || a.burner - b.burner);
  return { schedule, elapsed: Math.max(...loads), sequential: tasks.reduce((sum, task) => sum + task.minutes, 0) };
}

function day(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Use a real YYYY-MM-DD date.");
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error("Use a real YYYY-MM-DD date.");
  return date.getTime();
}
const dateKey = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Dates only: storage days are supplied by the reader, never inferred as food safety advice. */
export function planPrep(text: string, today: string) {
  const now = day(today);
  return rows(text).map(({ parts, index }) => {
    if (parts.length !== 3) throw new Error(`Row ${index + 1}: use dish | meal date | storage days.`);
    const meal = day(parts[1]);
    if (meal < now) throw new Error(`Row ${index + 1}: meal date precedes the planning date.`);
    if (!/^\d+$/.test(parts[2]!) || Number(parts[2]) > 365) throw new Error(`Row ${index + 1}: storage days must be 0–365.`);
    const earliest = Math.max(now, meal - Number(parts[2]) * DAY);
    return { name: parts[0]!, prep: dateKey(earliest), meal: dateKey(meal) };
  }).sort((a, b) => a.prep.localeCompare(b.prep) || a.meal.localeCompare(b.meal));
}

function money(value: string | undefined) {
  if (!value || !/^\d{1,9}(?:\.\d{1,2})?$/.test(value)) throw new Error("Prices must be nonnegative, with at most two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export function compareMenus(menuA: string, menuB: string, budget: string) {
  const total = (text: string) => rows(text).reduce((sum, { parts, index }) => {
    if (parts.length !== 2) throw new Error(`Row ${index + 1}: use dish | estimated cost.`);
    return sum + money(parts[1]);
  }, 0);
  const a = total(menuA);
  const b = total(menuB);
  const limit = money(budget);
  return { a, b, budget: limit, remainingA: limit - a, remainingB: limit - b, savingWithB: a - b };
}

/** Whole tasks only. Show leftovers explicitly; this greedy allocation does not prove infeasibility. */
export function assignPrep(tasksText: string, peopleText: string) {
  const people = parseTasks(peopleText).map(person => ({ name: person.name, capacity: person.minutes, used: 0, tasks: [] as Task[] }));
  if (people.length > 12 || new Set(people.map(person => person.name)).size !== people.length) throw new Error("Enter 1–12 people with distinct names.");
  const unassigned: Task[] = [];
  for (const task of parseTasks(tasksText).sort((a, b) => b.minutes - a.minutes || a.order - b.order)) {
    const person = people.filter(person => person.capacity - person.used >= task.minutes)
      .sort((a, b) => (a.capacity - a.used) - (b.capacity - b.used))[0];
    if (!person) { unassigned.push(task); continue; }
    person.used += task.minutes;
    person.tasks.push(task);
  }
  return { people, unassigned };
}
