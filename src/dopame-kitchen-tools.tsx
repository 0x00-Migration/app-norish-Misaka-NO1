"use client";

import { useId, useState, useSyncExternalStore, type SubmitEvent } from "react";
import { assignPrep, compareMenus, planBurners, planPrep } from "./kitchen-planning";

type Tool = "burners" | "prep" | "budget" | "people";
const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};


type PlanningInputs = { tool: Tool; tasks: string; people: string; prep: string; menuA: string; menuB: string; budget: string; burners: number; today: string; currency: string; zh: boolean };
function calculatePlan({ tool, tasks, people, prep, menuA, menuB, budget, burners, today, currency, zh }: PlanningInputs) {
      if (tool === "burners") {
        const plan = planBurners(tasks, burners);
        return ([
          zh ? `总用时 ${plan.elapsed} 分钟；依次完成需 ${plan.sequential} 分钟。` : `${plan.elapsed} minutes elapsed; ${plan.sequential} minutes sequentially.`,
          ...plan.schedule.map(row => zh ? `灶眼 ${row.burner} · 第 ${row.start}–${row.end} 分钟：${row.name}` : `Burner ${row.burner} · minute ${row.start}–${row.end}: ${row.name}`),
        ].join("\n"));
      } else if (tool === "prep") {
        return (planPrep(prep, today).map(row => zh ? `${row.prep} 可开始备菜：${row.name}（${row.meal} 食用）` : `${row.prep}: start preparing ${row.name} (meal ${row.meal})`).join("\n"));
      } else if (tool === "budget") {
        const plan = compareMenus(menuA, menuB, budget);
        const format = (cents: number) => new Intl.NumberFormat(zh ? "zh-CN" : "en", { style: "currency", currency }).format(cents / 100);
        const balance = (value: number) => value < 0 ? (zh ? `超支 ${format(-value)}` : `${format(-value)} over budget`) : (zh ? `剩余 ${format(value)}` : `${format(value)} remaining`);
        return ([
          `${zh ? "预算" : "Budget"}: ${format(plan.budget)}`,
          `${zh ? "菜单 A" : "Menu A"}: ${format(plan.a)} — ${balance(plan.remainingA)}`,
          `${zh ? "菜单 B" : "Menu B"}: ${format(plan.b)} — ${balance(plan.remainingB)}`,
          plan.savingWithB === 0 ? (zh ? "两份菜单费用相同。" : "Both menus cost the same.")
            : (zh ? `菜单 ${plan.savingWithB > 0 ? "B" : "A"} 少花 ${format(Math.abs(plan.savingWithB))}。` : `Menu ${plan.savingWithB > 0 ? "B" : "A"} saves ${format(Math.abs(plan.savingWithB))}.`),
        ].join("\n"));
      } else {
        const plan = assignPrep(tasks, people);
        return ([
          ...plan.people.map(person => `${person.name} (${person.used}/${person.capacity} ${zh ? "分钟" : "min"}): ${person.tasks.map(task => `${task.name} ${task.minutes}`).join(", ") || (zh ? "暂无任务" : "No tasks")}`),
          ...(plan.unassigned.length ? [zh ? "以下任务未分配，请调整可投入时间或拆分任务：" : "Unassigned: adjust available time or split these tasks:", ...plan.unassigned.map(task => `${task.name}: ${task.minutes} ${zh ? "分钟" : "min"}`)] : [zh ? "所有任务均已分配。" : "All tasks assigned."]),
        ].join("\n"));
      }

}
const serverDate = () => "";
function subscribeDate(onChange: () => void) {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
}

export default function DopameKitchenTools({ locale }: { locale: string }) {
  const zh = locale.startsWith("zh");
  const id = useId();
  const [tool, setTool] = useState<Tool>("burners");
  const [tasks, setTasks] = useState("");
  const [people, setPeople] = useState("");
  const [prep, setPrep] = useState("");
  const [menuA, setMenuA] = useState("");
  const [menuB, setMenuB] = useState("");
  const [budget, setBudget] = useState("");
  const [burners, setBurners] = useState(2);
  const defaultToday = useSyncExternalStore(subscribeDate, localDate, serverDate);
  const [today, setToday] = useState<string | null>(null);
  const [currency, setCurrency] = useState("CNY");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const resetResult = () => { setResult(""); setError(""); };
  const fieldClass = "bg-field text-foreground min-h-11 w-full rounded border p-2 text-base";
  const names = zh
    ? { burners: "错峰烹饪", prep: "备菜日期倒排", budget: "菜单预算比较", people: "家庭备菜分工" }
    : { burners: "Burner schedule", prep: "Prep date planner", budget: "Menu budget comparison", people: "Household prep assignments" };

  function calculate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    resetResult();
    const planningDate = today ?? defaultToday;
    try {
      setResult(calculatePlan({ tool, tasks, people, prep, menuA, menuB, budget, burners, today: planningDate, currency, zh }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to calculate plan.");
    }
  }

  function multiline(name: string, label: string, value: string, change: (value: string) => void, placeholder: string) {
    return <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${name}`}>{label}</label>
      <textarea id={`${id}-${name}`} className={fieldClass} rows={4} maxLength={20000} required value={value}
        placeholder={placeholder} onChange={event => { change(event.target.value); resetResult(); }} />
    </div>;
  }

  return <details className="bg-surface text-foreground w-full rounded-lg border shadow-sm">
    <summary className="cursor-pointer px-3 py-2 text-sm">{zh ? "厨房规划工具" : "Kitchen planning tools"}</summary>
    <form onSubmit={calculate} className="flex flex-col gap-3 p-3 pt-0">
      <label htmlFor={`${id}-tool`}>{zh ? "规划工具" : "Planning tool"}</label>
      <select id={`${id}-tool`} className={fieldClass} value={tool} onChange={event => { setTool(event.target.value as Tool); resetResult(); }}>
        {Object.entries(names).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      {(tool === "burners" || tool === "people") && multiline("tasks", zh ? "任务与耗时（每行：任务 | 分钟）" : "Tasks and durations (one per line: task | minutes)", tasks, setTasks, zh ? "煮饭 | 20\n炒蛋 | 8\n炒青菜 | 5" : "Cook rice | 20\nCook eggs | 8\nStir-fry vegetables | 5")}
      {tool === "burners" && <>
        <label htmlFor={`${id}-burners`}>{zh ? "可用灶眼数" : "Available burners"}</label>
        <input id={`${id}-burners`} className={fieldClass} type="number" min={1} max={8} step={1} required value={burners} onChange={event => { setBurners(Number(event.target.value)); resetResult(); }} />
        <p className="text-sm">{zh ? "每项独立任务占用一个灶眼，先排长任务；有先后依赖的步骤请分别规划。" : "Each independent task uses one burner. Longer tasks go first; plan dependent steps separately."}</p>
      </>}
      {tool === "prep" && <>
        <label htmlFor={`${id}-today`}>{zh ? "开始规划日期" : "Planning start date"}</label>
        <input id={`${id}-today`} className={fieldClass} type="text" required maxLength={10} pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" placeholder="YYYY-MM-DD" autoComplete="off" spellCheck={false} aria-describedby={`${id}-today-format`} value={today ?? defaultToday} onChange={event => { setToday(event.target.value); resetResult(); }} />
        <p id={`${id}-today-format`} className="text-sm">{zh ? "日期格式：YYYY-MM-DD，例如 2026-12-05。" : "Date format: YYYY-MM-DD, for example 2026-12-05."}</p>
        {multiline("prep", zh ? "备菜安排（每行：菜名 | 食用日期 | 可保存天数）" : "Prep plan (dish | meal date | storage days)", prep, setPrep, zh ? "咖喱 | 2026-12-06 | 2" : "Curry | 2026-12-06 | 2")}
        <p className="text-sm">{zh ? "按你输入的可保存天数计算最早备菜日期，不早于开始规划日期。" : "Calculate the earliest prep date using your storage duration, bounded by the planning start date."}</p>
      </>}
      {tool === "budget" && <>
        <label htmlFor={`${id}-currency`}>{zh ? "币种" : "Currency"}</label>
        <select id={`${id}-currency`} className={fieldClass} value={currency} onChange={event => { setCurrency(event.target.value); resetResult(); }}>
          {['CNY', 'USD', 'EUR'].map(value => <option key={value}>{value}</option>)}
        </select>
        <label htmlFor={`${id}-budget`}>{zh ? "预算" : "Budget"}</label>
        <input id={`${id}-budget`} className={fieldClass} type="text" inputMode="decimal" required value={budget} placeholder="100.00" onChange={event => { setBudget(event.target.value); resetResult(); }} />
        {multiline("menu-a", zh ? "菜单 A（每行：菜名 | 预计费用）" : "Menu A (dish | estimated cost)", menuA, setMenuA, zh ? "炒蛋 | 12.50\n蒸鱼 | 30.00" : "Eggs | 12.50\nFish | 30.00")}
        {multiline("menu-b", zh ? "菜单 B（每行：菜名 | 预计费用）" : "Menu B (dish | estimated cost)", menuB, setMenuB, zh ? "咖喱 | 25.00\n青菜 | 8.00" : "Curry | 25.00\nVegetables | 8.00")}
        <p className="text-sm">{zh ? "使用你输入的整道菜费用，不抓取价格、不换算汇率。" : "Use your estimated dish costs in one currency; no price lookup or currency conversion."}</p>
      </>}
      {tool === "people" && <>
        {multiline("people", zh ? "家庭成员（每行：姓名 | 可投入分钟）" : "Household members (name | available minutes)", people, setPeople, zh ? "小明 | 30\n小红 | 20" : "Alex | 30\nSam | 20")}
        <p className="text-sm">{zh ? "按整项任务安排，不超过每人的可投入时间。未分配任务会单独列出。" : "Assign whole tasks within each person's available time. Leftover tasks remain visible."}</p>
      </>}
      <button type="submit" className="rounded border px-3 py-2">{zh ? "生成规划" : "Generate plan"}</button>
      {error && <p role="alert">{error}</p>}
      {result && <div className="flex flex-col gap-1">
        <p role="status">{zh ? "规划已生成，可选择下方文字复制。" : "Plan generated. Select the text below to copy it."}</p>
        <label htmlFor={`${id}-result`}>{zh ? "规划结果" : "Planning result"}</label>
        <textarea id={`${id}-result`} className={fieldClass} rows={7} readOnly value={result} />
      </div>}
    </form>
  </details>;
}
