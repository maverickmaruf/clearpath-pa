import { NextResponse } from "next/server";
import { z } from "zod";
import { guardText, MAX_TEXT } from "./guard";
import { DOCS, getCase } from "./engine";
import type { Doc } from "./types";

const hits = new Map<string, number[]>();
/** 10 AI requests per minute per visitor. Best effort: memory is per function instance. */
export function limited(req: Request, max = 10): boolean {
  const key = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim(), now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60000);
  if (recent.length >= max) return true;
  if (hits.size > 5000) hits.clear();
  hits.set(key, [...recent, now]);
  return false;
}
export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

const Extra = z.object({ document_id: z.string().max(40), case_id: z.string().max(10), type: z.string().max(40), date: z.string().max(10), author_role: z.string().max(40), text: z.string().max(MAX_TEXT) });
export const Base = z.object({ case_id: z.string().regex(/^PA-10\d\d$/), attached: z.array(z.string().max(40)).max(10).default([]), extraDocs: z.array(Extra).max(10).default([]), disabled: z.array(z.string().max(20)).max(30).default([]) });

export async function readBody<T>(req: Request, schema: z.ZodType<T>): Promise<{ data: T } | { res: NextResponse }> {
  if (limited(req)) return { res: fail("Too many AI requests. Try again in a minute.", 429) };
  const raw = await req.text();
  if (raw.length > 60000) return { res: fail("Request is too large", 413) };
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return { res: fail("Invalid JSON", 400) }; }
  const p = schema.safeParse(json);
  return p.success ? { data: p.data } : { res: fail("Request does not match the schema", 400) };
}
export function loadCase(d: z.infer<typeof Base>) {
  const c = getCase(d.case_id);
  if (!c) return { res: fail("Unknown case", 404) };
  for (const x of d.extraDocs) {
    if (x.case_id !== c.case_id || DOCS.some((k) => k.document_id === x.document_id)) return { res: fail("Document does not belong to this case", 400) };
    const g = guardText(x.text); if (g) return { res: fail(g, 422) };
  }
  return { c, extra: d.extraDocs as Doc[] };
}