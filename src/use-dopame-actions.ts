"use client";

import { useEffect } from "react";
import { useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { createTRPCClient, httpLink, TRPCClientError } from "@trpc/client";
import superjson from "superjson";
import { z } from "zod";

import type { AppRouter } from "@norish/trpc/client";
import { usePlatform } from "./platform";
import { useTRPC } from "./trpc";
import { FullRecipeInsertSchema } from "@norish/shared/contracts/zod";
import { BASE_PATH } from "@norish/shared/lib/base-path";
import { generateOperationId } from "@norish/shared/lib/operation-helpers";

type Call = { signal: AbortSignal };
type Result = { ok: true; output: unknown } | { error: { code: string; message: string } };
type Actions = { handle(name: string, handler: (args: unknown, call: Call) => Promise<Result>): () => boolean };

const id = z.uuid();
const text = z.string().trim().min(1).max(2000);
const recipeInput = z.object({
  name: text.max(200),
  servings: z.number().int().min(1).max(1000).default(1),
  ingredients: z.array(z.object({
    name: text,
    amount: z.number().positive().max(1000000).nullable().default(null),
    unit: z.string().trim().max(100).nullable().default(null),
  }).strict()).min(1).max(200),
  steps: z.array(text).min(1).max(200),
}).strict();
const planInput = z.object({
  recipeId: id,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "日期必须是真实的 YYYY-MM-DD 日期"),
  slot: z.enum(["Breakfast", "Lunch", "Dinner", "Snack"]),
}).strict();
const groceriesInput = z.object({ recipeId: id, servings: z.number().int().min(1).max(1000).optional() }).strict();
const toggleInput = z.object({ groceryId: id, isDone: z.boolean() }).strict();
const searchInput = z.object({ search: z.string().trim().max(200).default("") }).strict();
const emptyInput = z.object({}).strict();

function registerActions(queryClient: QueryClient, trpc: ReturnType<typeof useTRPC>, userId: string | undefined) {
    let active = true;
    const unregister: (() => boolean)[] = [];
    const moduleName = "acde:actions";
    import(/* webpackIgnore: true */ moduleName).then(module => {
      if (!active) return;
      const actions = module.actions as Actions;
      // A dedicated HTTP transport reports only committed writes. The UI outbox is intentionally
      // not used here: a queued write must never be reported to the caller as a completed action.
      const client = createTRPCClient<AppRouter>({ links: [httpLink({
        url: `${BASE_PATH}/api/trpc`, transformer: superjson,
        headers: () => ({ "x-operation-id": generateOperationId() }),
        fetch: (url, options) => fetch(url, { ...options, credentials: "same-origin" }),
      })] });

      function register<T>(name: string, schema: z.ZodType<T>, run: (args: T, call: Call) => Promise<unknown>) {
        unregister.push(actions.handle(name, async (args, call) => {
          if (!active || call.signal.aborted) return { error: { code: "CANCELLED", message: "调用已取消。" } };
          if (!userId) return { error: { code: "UNAUTHORIZED", message: "请先在 Norish 中登录。" } };
          const parsed = schema.safeParse(args);
          if (!parsed.success) return { error: { code: "BAD_REQUEST", message: parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("; ") } };
          try {
            return { ok: true, output: await run(parsed.data, call) };
          } catch (error) {
            if (error instanceof TRPCClientError) {
              const code = (error.data as { code?: string } | undefined)?.code;
              return { error: { code: code ?? "REQUEST_FAILED", message: code === "UNAUTHORIZED" ? "登录已失效，请重新登录。" : "操作未确认完成，请先查询当前数据；写入操作请勿直接重试。" } };
            }
            return { error: { code: "REQUEST_FAILED", message: "操作未确认完成，请先查询当前数据；写入操作请勿直接重试。" } };
          }
        }));
      }
      const refresh = (...keys: QueryKey[]) => {
        for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey }).catch(() => {});
      };

      register("search_recipes", searchInput, async (args, call) => {
        const result = await client.recipes.list.query({ search: args.search, limit: 50 }, { signal: call.signal });
        return { recipes: result.recipes.map(recipe => ({ id: recipe.id, name: recipe.name, servings: recipe.servings })), total: result.total, limit: 50 };
      });
      register("create_recipe", recipeInput, async (args, call) => {
        const input = FullRecipeInsertSchema.parse({
          name: args.name, servings: args.servings, systemUsed: "metric",
          recipeIngredients: args.ingredients.map((ingredient, order) => ({
            ingredientName: ingredient.name, ingredientId: null, amount: ingredient.amount,
            unit: ingredient.unit, order, systemUsed: "metric",
          })),
          steps: args.steps.map((step, order) => ({ step, order, systemUsed: "metric" })),
        });
        const recipeId = await client.recipes.create.mutate(input, { signal: call.signal });
        refresh(trpc.recipes.pathKey());
        return { recipeId, name: args.name };
      });
      register("plan_recipe", planInput, async (args, call) => {
        const result = await client.calendar.createItem.mutate({ ...args, itemType: "recipe" }, { signal: call.signal });
        refresh(trpc.calendar.pathKey());
        return result;
      });
      register("recipe_to_groceries", groceriesInput, async (args, call) => {
        const recipe = await client.recipes.get.query({ id: args.recipeId }, { signal: call.signal });
        if (args.servings !== undefined && recipe.servings <= 0) throw new Error("Invalid recipe servings");
        const ratio = args.servings === undefined ? 1 : args.servings / recipe.servings;
        const lines = recipe.recipeIngredients.filter(line => line.systemUsed === recipe.systemUsed && !line.ingredientName.trim().startsWith("#"));
        if (!lines.length) return { ids: [], count: 0 };
        call.signal.throwIfAborted();
        const result = await client.groceries.create.mutate(lines.map(line => ({
          name: line.ingredientName, amount: line.amount === null ? null : line.amount * ratio,
          unit: line.unit, isDone: false, recipeIngredientId: line.id,
        })), { signal: call.signal });
        refresh(trpc.groceries.pathKey());
        return { ids: result.ids, count: result.ids.length };
      });
      register("list_groceries", emptyInput, async (_args, call) => {
        const result = await client.groceries.list.query(undefined, { signal: call.signal });
        return { groceries: result.groceries.map(line => ({ id: line.id, name: line.name, amount: line.amount, unit: line.unit, isDone: line.isDone })) };
      });
      register("set_grocery_done", toggleInput, async (args, call) => {
        const list = await client.groceries.list.query(undefined, { signal: call.signal });
        const line = list.groceries.find(item => item.id === args.groceryId);
        if (!line) return { found: false, changed: false };
        if (line.isDone === args.isDone) return { found: true, changed: false, isDone: line.isDone };
        call.signal.throwIfAborted();
        const result = await client.groceries.toggle.mutate({ groceries: [{ id: line.id, version: line.version }], isDone: args.isDone }, { signal: call.signal });
        refresh(trpc.groceries.pathKey());
        if (result.stale) throw new Error("Grocery changed concurrently");
        return { found: true, changed: true, isDone: args.isDone };
      });
    }).catch(() => {
      // This component is also built for a regular browser, which has no native action module.
    });
    return () => { active = false; unregister.forEach(remove => remove()); };
}

/** Native action bridge: only committed HTTP writes are reported as complete. */
export function useDopameActions() {
  const { session } = usePlatform();
  const queryClient = useQueryClient();
  const trpc = useTRPC();
  const userId = session.user?.id;
  useEffect(() => registerActions(queryClient, trpc, userId), [queryClient, trpc, userId]);
}
