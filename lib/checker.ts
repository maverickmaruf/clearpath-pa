import { z } from "zod";
import { applyRule, getCase, getRule, isActive, isInstruction, SERVICES } from "./engine";
import type { CheckResult, Doc, Draft, Finding, Rule } from "./types";

export const FindingSchema = z.object({
  rule_id: z.string(), status: z.enum(["met", "unmet", "conflict"]), document_id: z.string(), quote: z.string(), reason: z.string(),
});
export const EvidenceSchema = z.object({ case_id: z.string(), findings: z.array(FindingSchema) });
export const DraftSchema = z.object({
  case_id: z.string(), draft_type: z.enum(["packet", "appeal", "rehearsal", "patient_update"]),
  sentences: z.array(z.object({ text: z.string(), source_id: z.string(), reason: z.string() })), missing: z.array(z.string()),
});
const done = (errors: CheckResult["errors"]): CheckResult => ({ passed: errors.length === 0, errors });

export function checkFindings(caseId: string, raw: unknown, rules: Rule[], docs: Doc[]): CheckResult {
  const p = EvidenceSchema.safeParse(raw);
  if (!p.success) return done([{ code: "SCHEMA", item: p.error.issues[0]?.path.join(".") || "root" }]);
  const errors: CheckResult["errors"] = [];
  if (p.data.case_id !== caseId) errors.push({ code: "WRONG_CASE", item: p.data.case_id });
  for (const f of p.data.findings as Finding[]) {
    if (!rules.some((r) => r.rule_id === f.rule_id && isActive(r))) errors.push({ code: "RULE_NOT_ACTIVE", item: f.rule_id });
    if (f.reason.length > 140) errors.push({ code: "REASON_TOO_LONG", item: f.rule_id });
    if (f.document_id === "no source") { if (f.status === "met") errors.push({ code: "MET_WITHOUT_SOURCE", item: f.rule_id }); continue; }
    const d = docs.find((x) => x.document_id === f.document_id);
    if (!d) errors.push({ code: "UNKNOWN_DOCUMENT", item: f.document_id });
    else if (!f.quote || !d.text.includes(f.quote)) errors.push({ code: "QUOTE_NOT_IN_DOCUMENT", item: f.rule_id });
    else if (isInstruction(f.quote)) errors.push({ code: "INSTRUCTION_AS_EVIDENCE", item: f.rule_id });
  }
  return done(errors);
}

const CLINICAL = /\b(pain|weeks?|months?|reflex|weakness|therapy|naproxen|imaging|radiographs?|MRI|osteoarthritis|infection|walking|stairs|cauda equina|cancer|numbness|surgery|diagnos\w*|patient)\b/gi;
const SAFE = new Set(["patient"]);

export function checkDraft(caseId: string, raw: unknown, docs: Doc[]): CheckResult {
  const p = DraftSchema.safeParse(raw);
  if (!p.success) return done([{ code: "SCHEMA", item: p.error.issues[0]?.path.join(".") || "root" }]);
  const d = p.data as Draft, errors: CheckResult["errors"] = [];
  if (d.case_id !== caseId) errors.push({ code: "WRONG_CASE", item: d.case_id });
  if (!d.sentences.length) errors.push({ code: "EMPTY_DRAFT", item: "sentences" });
  if (d.sentences.reduce((n, s) => n + s.text.split(/\s+/).length, 0) > 450) errors.push({ code: "TOO_LONG", item: "450 words" });
  d.sentences.forEach((s, i) => {
    const item = `sentence ${i + 1}`;
    if (!s.reason.trim()) errors.push({ code: "NO_REASON", item });
    const quotes = [...s.text.matchAll(/["“]([^"”]+)["”]/g)].map((m) => m[1]);
    const doc = docs.find((x) => x.document_id === s.source_id), rule = getRule(s.source_id);
    if (!doc && !(rule && isActive(rule))) { errors.push({ code: "NO_SOURCE", item }); return; }
    const home = doc ? doc.text : `${rule!.criterion} ${rule!.objection}`;
    if (quotes.some((q) => !home.includes(q))) errors.push({ code: "QUOTE_NOT_IN_DOCUMENT", item });
    if (d.draft_type === "patient_update") return;
    // Text outside the quote may only use clinical words and numbers that appear in its source.
    // The ordered service name comes from the case record, so it is not a clinical claim.
    const rest = s.text.replace(/["“][^"”]+["”]/g, " ").replaceAll(SERVICES[getCase(caseId)?.service_code ?? ""] ?? "\0", " ");
    const words = (rest.match(CLINICAL) ?? []).map((w) => w.toLowerCase()).filter((w) => !SAFE.has(w));
    const lower = `${home} ${rule?.source_name ?? ""}`.toLowerCase();
    if (doc && !quotes.length) errors.push({ code: "CLINICAL_WITHOUT_QUOTE", item });
    if (words.some((w) => !lower.includes(w))) errors.push({ code: "UNSUPPORTED_CLINICAL_TEXT", item });
    if (doc && quotes.some(isInstruction)) errors.push({ code: "INSTRUCTION_AS_EVIDENCE", item });
  });
  return done(errors);
}
/** Recalculation guard: every finding marked met must still pass its fixed rule. */
export const recheckMet = (f: Finding, all: string) => f.status !== "met" || !!applyRule(f.rule_id, f.quote, all)?.ok;