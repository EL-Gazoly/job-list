// file-picker-web's tables (dirs, tasks). Same SERVER_KEY guard as data.ts.
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const tbl = v.union(v.literal("dirs"), v.literal("tasks"));

// Only our own server (Next routes + Mac scripts) may call these: every function demands the
// shared SERVER_KEY (`npx convex env set SERVER_KEY ...`), so the browser can never touch the tables.
const guard = (key: string) => { if (!process.env.SERVER_KEY || key !== process.env.SERVER_KEY) throw new Error("unauthorized"); };
const out = (d: Record<string, unknown>) => {
  const { _id, _creationTime, extId, extCreated, ...rest } = d;
  void _id; void _creationTime;
  return { ...rest, rowId: extId as string, rowCreated: extCreated as string };
};

/** tasks only: filter by status, newest first (or oldest first with order:"asc"). */
export const listTasks = query({
  args: { key: v.string(), status: v.optional(v.string()), limit: v.optional(v.number()), order: v.optional(v.union(v.literal("asc"), v.literal("desc"))) },
  handler: async (ctx, { key, status, limit, order }) => {
    guard(key);
    const n = Math.min(limit ?? 8, 100), ord = order ?? "desc";
    const rows = status
      ? await ctx.db.query("tasks").withIndex("by_status", (q) => q.eq("status", status)).order(ord).take(n)
      : await ctx.db.query("tasks").withIndex("by_created").order(ord).take(n);
    return rows.map(out);
  },
});

/** Every dir row's path + children hash input, used to seed the local manifest if it is lost. */
export const listDirs = query({
  args: { key: v.string(), cursor: v.optional(v.string()), limit: v.optional(v.number()) },
  handler: async (ctx, { key, cursor, limit }) => {
    guard(key);
    const page = await ctx.db.query("dirs").paginate({ numItems: Math.min(limit ?? 200, 500), cursor: cursor ?? null });
    return { rows: page.page.map((d) => ({ path: d.path, project: d.project, children: d.children })), cursor: page.continueCursor, done: page.isDone };
  },
});

export const get = query({
  args: { key: v.string(), table: tbl, id: v.string() },
  handler: async (ctx, { key, table, id }) => {
    guard(key);
    const d = await ctx.db.query(table).withIndex("by_ext", (q: any) => q.eq("extId", id)).unique();
    return d ? out(d) : null;
  },
});

export const upsert = mutation({
  args: { key: v.string(), table: tbl, id: v.string(), data: v.any(), created: v.optional(v.string()) },
  handler: async (ctx, { key, table, id, data, created }) => {
    guard(key);
    const d = await ctx.db.query(table).withIndex("by_ext", (q: any) => q.eq("extId", id)).unique();
    if (d) { await ctx.db.patch(d._id, data); return "updated"; }
    await ctx.db.insert(table, { ...data, extId: id, extCreated: created ?? new Date().toISOString() });
    return "created";
  },
});

export const patch = mutation({
  args: { key: v.string(), table: tbl, id: v.string(), data: v.any() },
  handler: async (ctx, { key, table, id, data }) => {
    guard(key);
    const d = await ctx.db.query(table).withIndex("by_ext", (q: any) => q.eq("extId", id)).unique();
    if (!d) throw new Error("NOT_FOUND");
    await ctx.db.patch(d._id, data);
    return "updated";
  },
});

export const upsertMany = mutation({
  args: { key: v.string(), table: tbl, rows: v.array(v.object({ id: v.string(), data: v.any() })) },
  handler: async (ctx, { key, table, rows }) => {
    guard(key);
    let created = 0, updated = 0;
    for (const r of rows) {
      const d = await ctx.db.query(table).withIndex("by_ext", (q: any) => q.eq("extId", r.id)).unique();
      if (d) { await ctx.db.patch(d._id, r.data); updated++; }
      else { await ctx.db.insert(table, { ...r.data, extId: r.id, extCreated: new Date().toISOString() }); created++; }
    }
    return { created, updated };
  },
});
