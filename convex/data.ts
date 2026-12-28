import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const TABLES = ["applications", "jobs", "packs", "skipped", "runs", "settings", "outreach_emails"] as const;
const tbl = v.union(...TABLES.map((t) => v.literal(t)));

// Writes/reads are only meant for our own server (Next routes + Mac scripts), never the browser:
// every function demands the shared SERVER_KEY (set with `npx convex env set SERVER_KEY ...`).
const guard = (key: string) => {
  if (!process.env.SERVER_KEY || key !== process.env.SERVER_KEY) throw new Error("unauthorized");
};
// Present rows the way Appwrite did (rowId / rowCreated) so callers barely change.
const out = (d: Record<string, unknown>) => {
  const { _id, _creationTime, extId, extCreated, ...rest } = d;
  void _id; void _creationTime;
  return { ...rest, rowId: extId as string, rowCreated: extCreated as string };
};

export const list = query({
  args: { key: v.string(), table: tbl, status: v.optional(v.array(v.string())), limit: v.optional(v.number()), omit: v.optional(v.array(v.string())), company: v.optional(v.string()) },
  handler: async (ctx, { key, table, status, limit, omit, company }) => {
    guard(key);
    const n = Math.min(limit ?? 500, 1000);
    let rows: Record<string, unknown>[];
    if (table === "outreach_emails") {
      // newest first by the day it was sent, not the day the row was written
      rows = company
        ? await ctx.db.query(table).withIndex("by_company", (q) => q.eq("company", company)).order("desc").take(n)
        : await ctx.db.query(table).withIndex("by_sent").order("desc").take(n);
    } else if (status && (table === "packs" || table === "skipped")) {
      rows = [];
      for (const st of status) rows.push(...(await ctx.db.query(table).withIndex("by_status", (q: any) => q.eq("status", st)).order("desc").take(n)));
      rows.sort((a, b) => String(b.extCreated).localeCompare(String(a.extCreated)));
      rows = rows.slice(0, n);
    } else {
      rows = await ctx.db.query(table).withIndex("by_created").order("desc").take(n);
    }
    return rows.map((r) => { const o = out(r) as Record<string, unknown>; for (const k of omit ?? []) delete o[k]; return o; });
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

/** Insert, or merge `data` into the existing row. Returns "created" | "updated". */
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

/** Merge `data` into an existing row; errors with NOT_FOUND when it is missing. */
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

/** Bulk upsert used by the import and by the hourly sync (one call instead of N). */
export const upsertMany = mutation({
  args: { key: v.string(), table: tbl, rows: v.array(v.object({ id: v.string(), data: v.any(), created: v.optional(v.string()) })) },
  handler: async (ctx, { key, table, rows }) => {
    guard(key);
    let created = 0, updated = 0;
    for (const r of rows) {
      const d = await ctx.db.query(table).withIndex("by_ext", (q: any) => q.eq("extId", r.id)).unique();
      if (d) { await ctx.db.patch(d._id, r.data); updated++; }
      else { await ctx.db.insert(table, { ...r.data, extId: r.id, extCreated: r.created ?? new Date().toISOString() }); created++; }
    }
    return { created, updated };
  },
});
