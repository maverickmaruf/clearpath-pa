import type { Case, Draft, Finding, Rule } from "./types";
import { assess, deadline, getRule, PLANS, SERVICES } from "./engine";
import { fmtDate } from "./time";

/** Offline Packet Agent: templates built only from checked, accepted findings. */
export function writeLetter(c: Case, type: "packet" | "appeal", rules: Rule[], findings: Finding[], corrections = {}, waiver = false): Draft {
  const a = assess(rules, findings, corrections, waiver), due = deadline(c);
  const order = findings.find((f) => f.rule_id.endsWith("-05"));
  const sentences: Draft["sentences"] = [];
  sentences.push(type === "appeal"
    ? { text: `We request reconsideration of the denial notice dated ${fmtDate(c.denial_notice_date!)} for ${SERVICES[c.service_code]}, CPT ${c.service_code}.`, source_id: "D-MA-APPEAL", reason: `The appeal is due ${due.label}.` }
    : { text: `We request prior authorization for ${SERVICES[c.service_code]}, CPT ${c.service_code}, under the ${PLANS[c.plan_type]} benefit.`, source_id: due.rule_id, reason: `The decision is due ${due.label}.` });
  if (type === "appeal") sentences.push({ text: `The payer wrote: "The stated reason was that dated conservative care was not found."`, source_id: `DOC-${c.case_id.slice(3)}-N`, reason: "This is the objection the appeal answers." });
  for (const l of a.lines) {
    if (l.state === "waived" && a.flag) {
      sentences.push({ text: `A physician confirmed the red-flag exception: "${a.flag.quote}"`, source_id: a.flag.document_id, reason: `Waives ${l.rule.rule_id} under R-LMR-RF.` });
    } else if (l.state === "met" && l.finding.document_id !== "no source") {
      sentences.push({ text: `${LEAD[l.rule.rule_id] ?? "The chart states"}: "${l.finding.quote}"`, source_id: l.finding.document_id, reason: `${l.rule.rule_id}: ${l.finding.reason}`.slice(0, 140) });
    }
  }
  if (order) sentences.push({ text: `These records address the criteria in the Synthetic payer policy, and we ask for ${type === "appeal" ? "the denial to be overturned" : "approval"}.`, source_id: order.rule_id, reason: `Readiness is ${a.readiness} of 100.` });
  const seen = new Set<string>();
  return { case_id: c.case_id, draft_type: type, sentences: sentences.filter((s) => !seen.has(s.text) && seen.add(s.text)), missing: a.lines.filter((l) => l.state === "unmet" || l.state === "conflict").map((l) => l.rule.criterion) };
}
const LEAD: Record<string, string> = {
  "R-LMR-01": "On duration, the chart states", "R-LMR-02": "On prior treatment, the record states", "R-LMR-03": "On examination, the chart states", "R-LMR-04": "On earlier studies, the chart states", "R-LMR-05": "The order states",
  "R-TKA-01": "On the joint itself, the chart states", "R-TKA-02": "On daily function, the chart states", "R-TKA-03": "On prior treatment, the record states", "R-TKA-04": "On safety, the chart states", "R-TKA-05": "The order states",
};

export function writeObjection(c: Case, rules: Rule[], findings: Finding[], corrections = {}, waiver = false) {
  const a = assess(rules, findings, corrections, waiver);
  const open = a.lines.filter((l) => l.state === "unmet" || l.state === "conflict").sort((x, y) => y.rule.weight - x.rule.weight);
  const top = open[0] ?? null;
  const draft: Draft = {
    case_id: c.case_id, draft_type: "rehearsal", missing: open.map((l) => l.rule.criterion),
    sentences: open.map((l) => ({ text: `${l.rule.objection}. The policy asks for: "${l.rule.criterion}"`, source_id: l.rule.rule_id, reason: l.finding.reason.slice(0, 140) })),
  };
  if (!open.length && a.lines.length) draft.sentences.push({ text: `Every criterion has a source. A reviewer may still test this one: "${a.lines[0].rule.criterion}"`, source_id: a.lines[0].rule.rule_id, reason: "It is the first criterion in the policy." });
  return { draft, top };
}
export const ruleName = (id: string) => getRule(id)?.criterion ?? id;