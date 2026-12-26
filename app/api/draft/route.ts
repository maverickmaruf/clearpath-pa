import { NextResponse } from "next/server";
import { z } from "zod";
import { packetAgent } from "@/lib/agents";
import { checkFindings, FindingSchema } from "@/lib/checker";
import { docsFor, rulesFor } from "@/lib/engine";
import { Base, fail, loadCase, readBody } from "@/lib/http";
export const maxDuration = 30;
const Corr = z.object({ status: z.enum(["met", "unmet", "conflict"]), document_id: z.string().max(40), quote: z.string().max(500), why: z.string().max(300), role: z.enum(["coordinator", "physician", "admin"]) });
const Body = Base.extend({ draft_type: z.enum(["packet", "appeal", "rehearsal"]), findings: z.array(FindingSchema).max(12), corrections: z.record(z.string(), Corr).default({}), waiver: z.boolean().default(false) });
export async function POST(req: Request) {
  const b = await readBody(req, Body); if ("res" in b) return b.res;
  const l = loadCase(b.data); if ("res" in l) return l.res;
  const t0 = Date.now(), docs = docsFor(l.c.case_id, b.data.attached, l.extra), rules = rulesFor(l.c, b.data.disabled);
  const findings = b.data.findings.filter((f) => rules.some((r) => r.rule_id === f.rule_id));
  if (!checkFindings(l.c.case_id, { case_id: l.c.case_id, findings }, rules, docs).passed) return fail("Findings failed the Checker", 422);
  if (b.data.draft_type === "appeal" && !l.c.denial_notice_date) return fail("This case has no denial", 400);
  const r = await packetAgent(l.c, b.data.draft_type, rules, docs, findings, b.data.corrections, b.data.waiver);
  return NextResponse.json({ ...r, duration_ms: Date.now() - t0 });
}