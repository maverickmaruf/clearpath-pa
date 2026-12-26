import { Card, Chip, Page, Table, Tag } from "@/components/ui";
import { docsFor, extract, getCase, RULES, rulesFor } from "@/lib/engine";
import { writeLetter } from "@/lib/writer";
export const metadata = { title: "Data" };
const TABLES = [
  ["Case", "case_id, label, patient_alias, plan_type, service_code, diagnosis_code, service_date, received_at, urgency, status", "Has many Documents, Findings, Drafts, Messages and AuditEvents"],
  ["Document", "document_id, case_id, type, date, author_role, text", "Belongs to one Case"],
  ["Rule", "rule_id, version, service_code, criterion, weight, source_name, source_url, effective_date, verified", "Has many Findings"],
  ["Finding", "rule_id, status, document_id, quote, reason", "Links one Rule to one Document"],
  ["Draft", "case_id, draft_type, sentences, missing", "Each sentence points to a Document or Rule"],
  ["Approval", "case_id, role, at, kind", "Belongs to one Draft"],
  ["Message", "case_id, from, text, at", "Belongs to one Case"],
  ["AuditEvent", "n, time, case_id, action, role, mode, check, old_value, new_value, prev_hash, hash", "Links to the event before it"],
];
export default function Data() {
  const c = getCase("PA-1001")!, rules = rulesFor(c), docs = docsFor("PA-1001", ["DOC-1001-B"]), findings = extract(rules, docs);
  const f = findings.find((x) => x.rule_id === "R-LMR-02")!, line = writeLetter(c, "packet", rules, findings).sentences.find((s) => s.source_id === f.document_id && s.text.includes(f.quote));
  return (
    <Page title="Data" lead="What the app stores, where it comes from and how long it lasts.">
      <Card title="Tables"><Table label="Data tables" head={["Table", "Fields", "Relationships"]} rows={TABLES.map(([a, b, d]) => [<b key="a">{a}</b>, b, d])} /></Card>
      <Card title="One fact from chart to approval, PA-1001">
        <ol className="steps">
          <li><b>Document sentence.</b> &quot;{f.quote}&quot; <Chip>{f.document_id}</Chip></li>
          <li><b>Finding.</b> {f.reason} <Chip>{f.rule_id}</Chip></li>
          <li><b>Accepted evidence.</b> A coordinator accepts the finding.</li>
          <li><b>Draft sentence.</b> {line?.text} <Chip>{line?.source_id}</Chip></li>
          <li><b>Approval.</b> A coordinator approves the packet, and the audit trail records it.</li>
        </ol>
      </Card>
      <Card title="Rules and sources">
        <Table label="Rules" head={["Rule", "What it says", "Source", "Effective", "Checked"]} rows={RULES.map((r) => [<code key="r">{r.rule_id}</code>, <>{r.criterion}{r.note && <small><br />{r.note}</small>}</>, r.source_url.startsWith("http") ? <a key="u" href={r.source_url} target="_blank" rel="noreferrer">{r.source_name}</a> : r.source_name, r.effective_date, <Tag key="t" s={r.verified ? "pass" : "fail"} label={!r.verified ? "Needs verification" : r.source_url.startsWith("http") ? "Checked at source" : "Synthetic"} />])} />
      </Card>
      <Card title="Location"><p>Your changes stay in this browser. Server functions run in Vercel region iad1, in the eastern United States, and keep no case data.</p><p>In live mode, Synthetic note text goes to the model provider, Anthropic. In offline mode, no text goes to a model.</p></Card>
      <Card title="Retention"><p>Demo data lasts until you reset or delete it.</p><p>Proposed for production, subject to legal review: US-only storage, 6-year logs, and record retention set by each customer.</p><p>A production version must meet HIPAA and Texas HB 300. We hold no certification.</p></Card>
    </Page>
  );
}
