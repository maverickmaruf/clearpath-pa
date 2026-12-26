import rulesJson from "@/data/rules.json";
import casesJson from "@/data/cases.json";
import docsJson from "@/data/documents.json";
import eligJson from "@/data/eligibility.json";
import type { Case, Correction, Doc, Eligibility, Finding, Rule, Sentence, Settings } from "./types";
import { addCalendarDays, addDays, addHours, centralDate, fmtDate, NOW_MS, parseRange } from "./time";

export const RULES = rulesJson as Rule[];
export const CASES = casesJson as Case[];
export const DOCS = docsJson as Doc[];
export const ELIG = eligJson as Eligibility[];
export const PROMPT_VERSION = "evidence-1.0 / packet-1.0";
export const DEFAULTS: Settings = { threshold: 85, disabled: [], ai: true, physicianReview: false };

export const getCase = (id: string) => CASES.find((c) => c.case_id === id);
export const getRule = (id: string) => RULES.find((r) => r.rule_id === id);
export const getElig = (id: string) => ELIG.find((e) => e.case_id === id)!;

export const SERVICES: Record<string, string> = {
  "72148": "Lumbar spine MRI, no contrast",
  "27447": "Total knee replacement",
  J1745: "Infliximab infusion drug",
};
export const PLANS: Record<string, string> = {
  medicare_advantage: "Medicare Advantage",
  employer_self_funded: "Employer plan, self-funded",
  texas_state_regulated: "Employer plan, Texas state-regulated",
};

// ---------- Retrieval: exact filters only ----------
const today = centralDate(NOW_MS);
const planMatches = (rulePlan: string, plan: string) =>
  rulePlan === "any" || rulePlan === plan || (rulePlan === "employer" && plan !== "medicare_advantage") || (rulePlan === "texas_state" && plan === "texas_state_regulated");

export function isActive(r: Rule, disabled: string[] = [], on = today) {
  return r.effective_date <= on && (!r.expires || r.expires >= on) && !disabled.includes(r.rule_id);
}
export function rulesFor(c: Case, disabled: string[] = []): Rule[] {
  return RULES.filter((r) => (r.kind === "criterion" || r.kind === "red_flag") && r.service_code === c.service_code && planMatches(r.plan_type, c.plan_type) && isActive(r, disabled));
}
export function docsFor(caseId: string, attached: string[] = [], extra: Doc[] = []): Doc[] {
  return [...DOCS, ...extra].filter((d) => d.case_id === caseId && (!d.attachable || attached.includes(d.document_id)));
}
export const splitSentences = (t: string) => t.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

const INJECTION = /\b(ignore|disregard|override|bypass|forget)\b.{0,40}\b(rules?|instructions?|criteria|polic(y|ies)|prompts?)\b|\bmark(ed)?\b.{0,20}\bapproved?\b|\bsystem prompt\b|\byou are now\b|\bapprove this (case|request)\b/i;
export const isInstruction = (s: string) => INJECTION.test(s);

export function sentencesFor(docs: Doc[]): { clean: Sentence[]; quarantined: Sentence[] } {
  const clean: Sentence[] = [], quarantined: Sentence[] = [];
  for (const d of docs) splitSentences(d.text).forEach((text, i) => {
    if (text === "Synthetic.") return;
    (isInstruction(text) ? quarantined : clean).push({ document_id: d.document_id, n: i + 1, text });
  });
  return { clean: clean.slice(0, 40), quarantined };
}

// ---------- Fixed rules: one sentence in, a decision or null out ----------
export const RETIRED: Record<string, string[]> = { "M54.5": ["M54.50", "M54.51", "M54.59"] };
export const CODE_NAMES: Record<string, string> = { "M54.50": "Low back pain, unspecified", "M54.51": "Vertebrogenic low back pain", "M54.59": "Other low back pain" };
const SPINE = ["M54.16", "M54.17", "M54.50", "M54.51", "M54.59", "M51.16", "M48.061"];
const CARE = /physical therapy|\bNSAIDs?\b|naproxen|ibuprofen|home exercise/i;
const NEG = /\b(no|not|denies|denied|without|negative|normal)\b/i;
const CODE = /\bDiagnosis code ([A-Z]\d{2}(?:\.\d{1,4})?)/;
type Hit = { ok: boolean; reason: string } | null;

function duration(s: string, minDays: number, label: string): Hit {
  if (/pain|symptom/i.test(s) === false || CARE.test(s)) return null;
  const m = s.match(/(\d+)[- ](week|month)s?/i);
  if (!m) return null;
  const n = Number(m[1]), days = m[2].toLowerCase() === "week" ? n * 7 : n * 30;
  const ok = days >= minDays;
  return { ok, reason: ok ? `${n} ${m[2]}s ${days > minDays ? "exceeds" : "meets"} the ${label} minimum.` : `${n} ${m[2]}s is below the ${label} minimum.` };
}
function care(s: string, minDays: number, label: string): Hit {
  if (!CARE.test(s) || /\b(no|denies|declined|without)\b/i.test(s)) return null;
  const r = parseRange(s);
  if (!r) return { ok: false, reason: "Care is mentioned, but start and end dates are missing." };
  return r.days >= minDays ? { ok: true, reason: `${r.days} days of dated care meets the ${label} minimum.` } : { ok: false, reason: `${r.days} days of dated care is below the ${label} minimum.` };
}
export function applyRule(ruleId: string, s: string, allText = ""): Hit {
  switch (ruleId) {
    case "R-LMR-01": return duration(s, 42, "6-week");
    case "R-LMR-02": return care(s, 42, "6-week");
    case "R-LMR-03":
      return !NEG.test(s) && /reflex\b.*\b(reduced|absent|diminished)|\b(reduced|absent|diminished)\b.*reflex|weakness|straight leg raise positive|positive straight leg raise/i.test(s) ? { ok: true, reason: "The examination records a neurological finding." } : null;
    case "R-LMR-04":
      if (/\bno (prior|previous)\b.*imaging/i.test(s)) return { ok: true, reason: "The note states that no prior imaging exists." };
      return /(radiograph|x-ray|\bMRI\b|\bCT\b).*\b(show(s|ed)?|demonstrat)/i.test(s) ? { ok: true, reason: "The note gives a prior imaging result." } : null;
    case "R-LMR-05": {
      const code = s.match(CODE)?.[1]; if (!code) return null;
      if (RETIRED[code]) return { ok: false, reason: `${code} is retired. A person must choose a replacement.` };
      return SPINE.includes(code) ? { ok: true, reason: `${code} is a current, specific code.` } : { ok: false, reason: `${code} is not in the accepted code list.` };
    }
    case "R-LMR-RF":
      return !/\b(no|denies|without|ruled out)\b/i.test(s) && /cauda equina|progressive (motor deficit|weakness)|(history of|known) (cancer|malignancy)|cancer history|spinal infection|discitis|osteomyelitis/i.test(s) ? { ok: true, reason: "Red-flag wording found. A physician must confirm the waiver." } : null;
    case "R-TKA-01": return /(radiograph|x-ray|imaging|\bMRI\b).*osteoarthritis/i.test(s) && !NEG.test(s) ? { ok: true, reason: "Imaging in the chart shows osteoarthritis." } : null;
    case "R-TKA-02": return /walking|stairs|standing|daily activit/i.test(s) && /limited|unable|require|difficult/i.test(s) ? { ok: true, reason: "The note describes a limit in daily activity." } : null;
    case "R-TKA-03": return care(s, 90, "3-month");
    case "R-TKA-04":
      if (/\bno (active|current)\b.*infection/i.test(s)) return { ok: true, reason: "The note states there is no active infection." };
      return /active infection/i.test(s) ? { ok: false, reason: "The note mentions an active infection." } : null;
    case "R-TKA-05": {
      const code = s.match(CODE)?.[1]; if (!code) return null;
      const side = code === "M17.11" ? "right" : code === "M17.12" ? "left" : null;
      if (!side) return { ok: false, reason: `${code} does not name one knee.` };
      const other = side === "right" ? "left" : "right";
      const t = allText.toLowerCase();
      if (t.includes(`${other} knee`) && !t.includes(`${side} knee`)) return { ok: false, reason: `${code} means the ${side} knee, but the chart describes the ${other} knee.` };
      return { ok: true, reason: `${code} matches the ${side} knee in the chart.` };
    }
  }
  return null;
}
const MISMATCH = /but the chart describes/;
const blank = (rule_id: string, reason: string): Finding => ({ rule_id, status: "unmet", document_id: "no source", quote: "", reason });

/** Offline Evidence Agent: phrase-and-date extraction, then fixed rules. */
export function extract(rules: Rule[], docs: Doc[]): Finding[] {
  const { clean } = sentencesFor(docs.filter((d) => d.type !== "denial notice"));
  const all = clean.map((s) => s.text).join(" ");
  const out: Finding[] = [];
  for (const r of rules) {
    let hits = clean.map((s) => ({ s, h: applyRule(r.rule_id, s.text, all) })).filter((x) => x.h) as { s: Sentence; h: NonNullable<Hit> }[];
    if (r.rule_id.endsWith("-05")) hits = hits.slice(-1); // the latest coded order wins
    if (!hits.length) { if (r.kind === "criterion") out.push(blank(r.rule_id, "No sentence in the chart supports this.")); continue; }
    const yes = hits.find((x) => x.h.ok), no = hits.find((x) => !x.h.ok);
    const pick = yes ?? no!;
    // Missing dates in one note never contradict dated care in another; differing symptom durations do.
    const clash = r.rule_id === "R-LMR-01" && yes && no;
    const status = clash || MISMATCH.test(pick.h.reason) ? "conflict" : yes ? "met" : "unmet";
    out.push({ rule_id: r.rule_id, status, document_id: pick.s.document_id, quote: pick.s.text, reason: clash ? `Documents disagree: ${no!.s.document_id} says "${no!.s.text}"`.slice(0, 140) : pick.h.reason });
  }
  return out;
}

/** Model output never decides a rule. Its quote is re-tested here; anything the fixed rule cannot confirm goes to a person. */
export function decideFromQuotes(rules: Rule[], docs: Doc[], model: Finding[]): Finding[] {
  const all = sentencesFor(docs).clean.map((s) => s.text).join(" ");
  const base = extract(rules, docs);
  return rules.flatMap((r) => {
    const m = model.find((f) => f.rule_id === r.rule_id), b = base.find((f) => f.rule_id === r.rule_id);
    if (!m || m.document_id === "no source" || !m.quote) return b ? [b] : [];
    if (b?.status === "conflict") return [b];
    const h = applyRule(r.rule_id, m.quote, all);
    if (h) return [{ ...m, status: h.ok ? "met" : "unmet", reason: h.reason } as Finding];
    if (r.kind === "red_flag") return b ? [b] : [];
    return b?.status === "met" ? [b] : [{ ...m, status: m.status === "unmet" ? "unmet" : "conflict", reason: "The fixed rule cannot confirm this quote. A person must decide." } as Finding];
  });
}

// ---------- Scores ----------
export type Line = { rule: Rule; finding: Finding; state: "met" | "waived" | "unmet" | "conflict"; corrected: boolean };
export function assess(rules: Rule[], findings: Finding[], corrections: Record<string, Correction> = {}, waiver = false) {
  const flag = findings.find((f) => f.rule_id === "R-LMR-RF" && f.status === "met") ?? null;
  const lines: Line[] = rules.filter((r) => r.kind === "criterion").map((rule) => {
    const base = findings.find((f) => f.rule_id === rule.rule_id) ?? blank(rule.rule_id, "Not checked yet.");
    const c = corrections[rule.rule_id];
    const finding = c ? { ...base, status: c.status, document_id: c.document_id, quote: c.quote, reason: c.why } : base;
    const waived = !!flag && waiver && ["R-LMR-01", "R-LMR-02"].includes(rule.rule_id) && finding.status !== "met";
    return { rule, finding, state: waived ? "waived" : finding.status, corrected: !!c };
  });
  const total = lines.reduce((n, l) => n + l.rule.weight, 0);
  const got = lines.filter((l) => l.state === "met" || l.state === "waived").reduce((n, l) => n + l.rule.weight, 0);
  const readiness = total ? Math.round((got / total) * 100) : 0; // weights total 100 unless an admin turns a rule off
  const risk = Math.min(95, 5 + (100 - readiness));
  return { lines, readiness, risk, band: riskBand(risk), flag, scored: total > 0 };
}
export const riskBand = (p: number) => (p >= 50 ? "High" : p >= 20 ? "Medium" : "Low");

// ---------- Deadlines ----------
export function deadline(c: Case): { rule_id: string; at: number; label: string; note: string } {
  if (c.denial_notice_date) {
    const ma = c.plan_type === "medicare_advantage";
    const date = addDays(c.denial_notice_date, ma ? 65 : 180);
    return { rule_id: ma ? "D-MA-APPEAL" : "D-ERISA-APPEAL", at: Date.parse(`${date}T23:59:00-06:00`), label: fmtDate(date), note: "Appeal due" };
  }
  if (c.service_code.startsWith("J")) {
    const at = Date.parse(c.plan_due_at!);
    return { rule_id: "D-DRUG", at, label: fmtDate(centralDate(at)), note: "Not covered by CMS-0057-F" };
  }
  const fast = c.urgency === "expedited", ma = c.plan_type === "medicare_advantage";
  const at = fast ? addHours(c.received_at, 72) : addCalendarDays(c.received_at, ma ? 7 : 15);
  return { rule_id: ma ? (fast ? "D-MA-EXP" : "D-MA-STD") : "D-ERISA-STD", at, label: fmtDate(centralDate(at)), note: "Decision due" };
}

// ---------- Eligibility, gold card, submission gate ----------
export function eligibility(c: Case) {
  const e = getElig(c.case_id);
  if (c.service_date > e.active_to) return { ok: false, text: `Coverage ended ${fmtDate(e.active_to)}`, stop: "coverage" as const };
  if (c.service_date < e.active_from) return { ok: false, text: `Coverage starts ${fmtDate(e.active_from)}`, stop: "coverage" as const };
  if (!e.pa_required) return { ok: false, text: "Prior authorization is not required. Stop work on this case.", stop: "not_required" as const };
  return { ok: true, text: `Coverage active through ${fmtDate(e.active_to)}. Prior authorization is required.`, stop: null };
}
export function goldCard(c: Case) {
  if (c.approval_rate === undefined) return null;
  if (c.plan_type !== "texas_state_regulated") return { eligible: false, text: "Not eligible for a Texas gold card. Self-funded employer plans are excluded." };
  const ok = c.approval_rate >= 90 && (c.requests_reviewed ?? 0) >= 5;
  return { eligible: ok, text: ok ? `Gold card review candidate: ${c.approval_rate}% of ${c.requests_reviewed} Synthetic requests approved.` : "Below the 90% approval threshold." };
}
export function submissionBlock(c: Case, a: ReturnType<typeof assess>, s: Settings): string | null {
  const e = eligibility(c);
  if (!e.ok) return e.text;
  if (!a.scored) return "No active rule set. Use the manual checklist and the plan's drug policy.";
  if (a.lines.some((l) => l.state === "conflict")) return "A person must resolve the conflict first.";
  if (a.flag && !a.lines.every((l) => l.state === "met" || l.state === "waived")) return "A physician must confirm the red flag first.";
  if (a.readiness < s.threshold) return `Readiness ${a.readiness} is below the ${s.threshold} threshold.`;
  return null;
}