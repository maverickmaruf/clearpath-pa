import { NextResponse } from "next/server";
import { evidenceAgent } from "@/lib/agents";
import { docsFor, rulesFor } from "@/lib/engine";
import { Base, loadCase, readBody } from "@/lib/http";
export const maxDuration = 30;
export async function POST(req: Request) {
  const b = await readBody(req, Base); if ("res" in b) return b.res;
  const l = loadCase(b.data); if ("res" in l) return l.res;
  const t0 = Date.now(), docs = docsFor(l.c.case_id, b.data.attached, l.extra);
  const r = await evidenceAgent(l.c, rulesFor(l.c, b.data.disabled), docs);
  return NextResponse.json({ ...r, duration_ms: Date.now() - t0 });
}