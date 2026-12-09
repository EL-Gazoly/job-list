import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

// HTTP actions (https://<deployment>.convex.site) for the Mac-side scripts.
// Auth: `Authorization: Bearer <SERVER_KEY>`.
const http = httpRouter();
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
const keyOf = (req: Request) => (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");

for (const [path, fn] of [["/list", api.data.list], ["/get", api.data.get]] as const) {
  http.route({ path, method: "POST", handler: httpAction(async (ctx, req) => {
    try { return json(await ctx.runQuery(fn as any, { ...(await req.json()), key: keyOf(req) })); } catch (e) { return json({ error: String((e as Error).message) }, 400); }
  }) });
}
for (const [path, fn] of [["/upsert", api.data.upsert], ["/patch", api.data.patch], ["/upsertMany", api.data.upsertMany]] as const) {
  http.route({ path, method: "POST", handler: httpAction(async (ctx, req) => {
    try { return json(await ctx.runMutation(fn as any, { ...(await req.json()), key: keyOf(req) })); } catch (e) { return json({ error: String((e as Error).message) }, 400); }
  }) });
}
export default http;
