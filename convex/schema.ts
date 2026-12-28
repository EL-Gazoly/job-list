import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Every table keeps the Appwrite column names (snake_case strings) so the app, the sync
// scripts and the migrated data stay 1:1. `extId` is the old Appwrite row id (sha1 hex),
// `extCreated` the old $createdAt (ISO), so ordering and ids survive the migration.
const s = v.optional(v.string());
const base = { extId: v.string(), extCreated: v.string() };
const table = (fields: Record<string, ReturnType<typeof v.optional>>, extra?: (t: any) => any) => {
  const t = defineTable({ ...base, ...fields }).index("by_ext", ["extId"]).index("by_created", ["extCreated"]);
  return extra ? extra(t) : t;
};

export default defineSchema({
  applications: table({ company: s, role: s, region: s, status: s, applied_on: s, link: s, ask: s, notes: s, description: s, website: s, route: s, visa: s, signal: s, signal_note: s, signal_at: s }),
  jobs: table({ source: s, title: s, company: s, location: s, salary: s, url: s, posted: s, applied_status: s, fetched_at: s }),
  packs: table({ company: s, role: s, link: s, route: s, visa: s, website: s, reason: s, apply_via: s, status: s, created: s, updated: s, cover_letter: s, answers: s, cv_md: s, cv_pdf: s }, (t) => t.index("by_status", ["status", "extCreated"])),
  skipped: table({ company: s, title: s, location: s, route: s, url: s, reason: s, source: s, status: s, created: s, note: s }, (t) => t.index("by_status", ["status", "extCreated"])),
  runs: table({ started: s, mode: s, status: s, reason: s, sent_today: s, cap: s, summary: s }),
  // emails sent to recruiters and companies. application_id is an applications extId (no foreign keys in Convex)
  outreach_emails: table({ application_id: s, company: s, role_title: s, recipient_name: s, recipient_address: s, address_source_url: s, sent_at: s, subject: s, body: s, cv_file: s, channel: s, status: s, notes: s }, (t) => t.index("by_company", ["company", "sent_at"]).index("by_sent", ["sent_at", "extCreated"])),
  // file-picker-web shares this deployment (see convex/picker.ts)
  dirs: defineTable({ extId: v.string(), extCreated: v.string(), path: s, project: s, children: s, updated: s }).index("by_ext", ["extId"]),
  tasks: defineTable({ extId: v.string(), extCreated: v.string(), project: s, files: s, task: s, figma: s, status: s, result: s, created: s, updated: s })
    .index("by_ext", ["extId"]).index("by_created", ["extCreated"]).index("by_status", ["status", "extCreated"]),
  settings: table({ rev: s, enabled: s, dailyCap: s, hourStart: s, hourEnd: s, state: s, last_check: s, sent_today: s, updated: s }),
});
