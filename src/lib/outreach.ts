export const CHANNELS = ["email", "linkedin"] as const;
export const OUTREACH_STATUSES = [
  { value: "sent", label: "Sent", style: "border-sky-400/40 text-sky-300" },
  { value: "replied", label: "Replied", style: "border-emerald-400/40 text-emerald-300" },
  { value: "bounced", label: "Bounced", style: "border-rose-400/40 text-rose-300" },
  { value: "no_reply", label: "No reply", style: "border-white/20 text-white/70" },
] as const;

export type OutreachEmail = {
  id: string; application_id: string | null; company: string; role_title: string; recipient_name: string; recipient_address: string;
  address_source_url: string; sent_at: string; subject: string; body: string; cv_file: string; channel: string; status: string; notes: string; created_at: string;
};

/** Text fields and their length limits. */
export const FIELDS = {
  application_id: 32, company: 255, role_title: 255, recipient_name: 255, recipient_address: 500, address_source_url: 1000,
  sent_at: 10, subject: 500, body: 20000, cv_file: 255, channel: 10, status: 10, notes: 2000,
} as const;
export type Field = keyof typeof FIELDS;

export const isStatus = (s: string) => OUTREACH_STATUSES.some((o) => o.value === s);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const isWebUrl = (s: string) => { try { return /^https?:$/.test(new URL(s).protocol); } catch { return false; } };

/** Only the fields the caller sent, cleaned; a string result is the reason they were refused. */
export function parseFields(input: Record<string, unknown>): Partial<Record<Field, string>> | string {
  const out: Partial<Record<Field, string>> = {};
  for (const [name, value] of Object.entries(input)) {
    if (!(name in FIELDS)) return `Unknown field: ${name}`;
    if (value === null && name === "application_id") { out.application_id = ""; continue; }
    if (typeof value !== "string") return `${name} must be text`;
    const text = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
    if (text.length > FIELDS[name as Field]) return `${name} is too long`;
    out[name as Field] = text;
  }
  if (out.application_id && !/^[a-f0-9]{32}$/.test(out.application_id)) return "application_id is not an application id";
  if (out.channel !== undefined && !(CHANNELS as readonly string[]).includes(out.channel)) return "channel must be email or linkedin";
  if (out.status !== undefined && !isStatus(out.status)) return "status must be sent, replied, bounced or no_reply";
  if (out.sent_at !== undefined && !isDate(out.sent_at)) return "sent_at must be a date, YYYY-MM-DD";
  if (out.address_source_url && !isWebUrl(out.address_source_url)) return "address_source_url must be an http(s) URL";
  return out;
}
