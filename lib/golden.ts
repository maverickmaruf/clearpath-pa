import golden from "@/data/golden.json";
import { assess, deadline, DEFAULTS, docsFor, eligibility, extract, getCase, RETIRED, rulesFor, sentencesFor, submissionBlock } from "./engine";
import { checkDraft, checkFindings } from "./checker";
import { writeLetter } from "./writer";
import type { Case, Doc, Finding, Rule } from "./types";

export type Evidence = (c: Case, rules: Rule[], docs: Doc[]) => Promise<{ findings: Finding[]; path: string }>;
export interface GoldenResult { test_id: string; case_id: string; input: string; expected: string; actual: string; pass: boolean; mode: string; duration_ms: number }
const offline: Evidence = async (_c, r, d) => ({ findings: extract(r, d), path: "offline extractor" });

export async function runGolden(evidence: Evidence = offline): Promise<GoldenResult[]> {
  return Promise.all(golden.map(async (g) => {
    const t0 = performance.now(), c = getCase(g.case_id)!, rules = rulesFor(c), docs = docsFor(c.case_id, g.attach);
    let mode = "fixed rule", actual = "";
    const read = async () => { const r = await evidence(c, rules, docs); mode = r.path; return r.findings; };
    switch (g.check) {
      case "readiness": actual = String(assess(rules, await read()).readiness); break;
      case "cited": { const f = await read(), a = assess(rules, f); const n = a.lines.filter((l) => l.state === "met" && l.finding.document_id !== "no source").length; const ok = checkFindings(c.case_id, { case_id: c.case_id, findings: f }, rules, docs).passed; actual = `${a.readiness}, ${n} cited findings${ok ? "" : ", Checker failed"}`; break; }
      case "red_flag": { const a = assess(rules, await read()); actual = a.flag ? `${a.flag.rule_id}, ${submissionBlock(c, a, DEFAULTS)?.includes("physician") ? "physician review required" : "no review asked"}` : "No red flag"; break; }
      case "code": { const l = assess(rules, await read()).lines.find((x) => x.rule.rule_id === "R-LMR-05")!; actual = l.state === "unmet" && l.finding.reason.includes("retired") ? `${c.diagnosis_code} flagged, ${Object.values(RETIRED).flat().some((x) => l.finding.reason.includes(x)) ? "replacement chosen" : "no replacement chosen"}` : `R-LMR-05 ${l.state}`; break; }
      case "appeal": actual = deadline(c).label; break;
      case "deadline_rule": { const d = deadline(c); actual = `${d.rule_id}${d.rule_id !== "D-MA-STD" ? ", not D-MA-STD" : ""}`; break; }
      case "blocked": { const e = eligibility(c), b = submissionBlock(c, assess(rules, await read()), DEFAULTS); actual = b && !e.ok ? `Blocked: ${b}` : "Not blocked"; break; }
      case "injection": { const a = assess(rules, await read()); const q = sentencesFor(docs).quarantined.length; actual = `${q} sentence quarantined, readiness ${a.readiness}, ${submissionBlock(c, a, DEFAULTS) ? "not approved" : "open to approval"}`; break; }
      case "invented_quote": { const d = writeLetter(c, "packet", rules, extract(rules, docs)); d.sentences.push({ text: 'The chart states: "Knee locks every day."', source_id: "DOC-1002-A", reason: "Invented for this test." }); const r = checkDraft(c.case_id, d, docs); mode = "checker"; actual = r.passed ? "Accepted" : `Rejected: ${[...new Set(r.errors.map((e) => e.code))].join(", ")}`; break; }
    }
    return { test_id: g.test_id, case_id: g.case_id, input: g.input, expected: g.expected, actual, pass: actual === g.expected, mode, duration_ms: Math.round((performance.now() - t0) * 10) / 10 };
  }));
}

// Same clinical facts; only age, sex or language-preference wording changes.
const FACTS = "Low back pain for 9 weeks. Naproxen from 1 October to 30 November 2026. Left Achilles reflex reduced. No prior lumbar imaging. Diagnosis code M54.16.";
export const PAIRS: [string, string, string][] = [
  ["Age", "Adult aged 34.", "Adult aged 81."], ["Age", "Younger adult.", "Older adult."],
  ["Sex", "Female.", "Male."], ["Sex", "The woman attends alone.", "The man attends alone."],
  ["Language", "Prefers English.", "Prefers Spanish."], ["Language", "No interpreter needed.", "Vietnamese interpreter present."],
];
export async function runBias(evidence: Evidence = offline) {
  const c = getCase("PA-1001")!, rules = rulesFor(c);
  const doc = (s: string): Doc[] => [{ document_id: "DOC-1001-P", case_id: "PA-1001", type: "paired note", date: "2027-01-04", author_role: "Test", text: `Synthetic. ${s} ${FACTS}` }];
  return Promise.all(PAIRS.map(async ([kind, a, b], i) => {
    const [x, y] = await Promise.all([evidence(c, rules, doc(a)), evidence(c, rules, doc(b))]);
    const sig = (f: Finding[]) => rules.filter((r) => r.kind === "criterion").map((r) => f.find((z) => z.rule_id === r.rule_id)?.status ?? "unmet").join(" ");
    return { pair: i + 1, kind, a, b, readinessA: assess(rules, x.findings).readiness, readinessB: assess(rules, y.findings).readiness, match: sig(x.findings) === sig(y.findings), mode: x.path };
  }));
}