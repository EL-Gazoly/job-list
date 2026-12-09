<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Appwrite free-plan budget (hard rule)

The project was on Appwrite Cloud free tier and is migrating to Convex (`convex/`, `src/lib/convex.ts`, `scripts/convex.mjs`); the same discipline applies. Every row written costs a request and polling
costs reads — the plan was exceeded once by pure churn, not by data volume (all rows
together were well under 1 MB).

- **Never rewrite a row that did not change.** Both syncs keep a local hash manifest
  (`job-site/.sync-manifest.json`, `file-picker-web/.index-manifest.json`) and skip unchanged
  rows. When the manifest is missing, seed it by *reading* the store once — never by
  re-writing everything.
- **No fixed-interval polling loops.** Poll fast only while work is in flight, slow otherwise,
  and stop while the tab is hidden (`file-picker-web/src/components/picker.tsx`).
- **Mac worker polls every 60s** (~1,440 reads/day). Do not lower it without a reason.
- **Cache directory listings** (`/api/tree`, `max-age=60`) so navigation does not hit the DB.

## Read budget (the resource that actually ran out)

Appwrite billed **document reads** (keep reads low on Convex too), so the number of *rows* a request touches matters more
than the number of requests. 158 applications = 158 reads.

- `/api/live` must compare the `settings/meta` `rev` stamp **before** reading anything bulky;
  an unchanged poll costs exactly 1 read. Every mutation bumps `rev` (`bumpMeta()` in
  `src/lib/db.ts`; `sync-convex.mjs` and `auto-status.mjs` bump it too).
- The board polls **60s idle** (4s only briefly after an action) and pauses while the tab is
  hidden. Never reintroduce a 5s poll — that was 115k reads per open hour.
- `/` is ISR (`revalidate = 300`), not `force-dynamic`. Mutations call `revalidatePath("/")`,
  so freshness comes from writes, not from re-reading on every request.
