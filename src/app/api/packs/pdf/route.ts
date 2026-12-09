import { NextResponse } from "next/server";
import { configured, get } from "@/lib/convex";
import { HEX32, codeOk, headerCode, limited } from "@/lib/guard";

export async function GET(req: Request) {
  if (limited(req, "packs-pdf", 20)) return NextResponse.json({ error: "slow down" }, { status: 429 });
  if (!configured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  if (!codeOk(headerCode(req))) return NextResponse.json({ error: "locked" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!HEX32.test(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  try {
    const r = await get("packs", id);
    if (!r) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (!r.cv_pdf) return NextResponse.json({ error: "no PDF for this pack" }, { status: 404 });
    const name = `Adham-ElGazoly-CV-${(r.company || "tailored").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}.pdf`;
    return new NextResponse(Buffer.from(r.cv_pdf, "base64"), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
  } catch { return NextResponse.json({ error: "not found" }, { status: 404 }); }
}
