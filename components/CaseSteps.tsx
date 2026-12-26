"use client";
import { useState } from "react";
import { deadline, eligibility, submissionBlock } from "@/lib/engine";
import { checkDraft } from "@/lib/checker";
import { writeObjection } from "@/lib/writer";
import { rulesFor } from "@/lib/engine";
import { approvalAction, can, ROLE_NAMES } from "@/lib/perm";
import { guardText } from "@/lib/guard";
import { fmtMoment, NOW_MS } from "@/lib/time";
import { localDate, tr, type Key } from "@/lib/i18n";
import type { Draft } from "@/lib/types";
import { CaseHead, Letter } from "./CaseParts";
import { useCase } from "./Store";
import { Button, Card, Chip, Icon, Notice, Skeleton, Tag } from "./ui";

export function Rehearsal({ id }: { id: string }) {
  const s = useCase(id), [d, setD] = useState<Draft | null>(null), [busy, setBusy] = useState(false);
  if (!s.ready) return <div className="page"><CaseHead id={id} /><Skeleton label="Loading the case" /></div>;
  const findings = s.a.lines.map((l) => l.finding).concat(s.a.flag ? [s.a.flag] : []);
  const top = writeObjection(s.c, rulesFor(s.c, s.settings.disabled), findings, s.cs.corrections, s.cs.waiver).top;
  const go = async () => { setBusy(true); try { setD(await s.draft(id, "rehearsal")); } finally { setBusy(false); } };
  return (
    <div className="page narrow"><CaseHead id={id} />
      <h2>Denial Rehearsal</h2><p className="lead">Hear the likely objection now, while there is time to fix it. The rehearsal uses open criteria only.</p>
      {!s.a.scored ? <Notice>No Synthetic rule set covers this service. Use the manual checklist on the case page.</Notice> : !d && <div className="actions"><Button kind="primary" disabled={busy} onClick={go}>Argue as payer</Button><span className="hint">Accept evidence to begin a packet, or rehearse with the checked findings.</span></div>}
      {busy && <Skeleton rows={3} label="Writing the objection" />}
      {d && !busy && (top
        ? <Card tone="gap" title={<>Strongest objection: <span data-testid="objection">{top.rule.objection}</span></>}>
            <p className="argument">The policy asks for {top.rule.criterion.toLowerCase()}. {top.finding.reason}</p>
            <p><Chip>{top.rule.rule_id}</Chip> <Chip>{top.finding.document_id}</Chip> {top.rule.weight} risk points</p><p>{top.rule.fix}</p>
            <Button kind="primary" href={`/app/case/${id}`}>Go to the fix</Button>
          </Card>
        : <Notice icon="check"><b>No open objection.</b><p>Every criterion has an accepted or checked source.</p></Notice>)}
      {d && !busy && <Letter draft={d} path={s.mode} check={checkDraft(id, d, s.docs)} title="Payer argument" />}
    </div>
  );
}

export function Review({ id }: { id: string }) {
  const s = useCase(id), { c, cs, a, settings, role } = s, [text, setText] = useState(""), [msg, setMsg] = useState("");
  if (!s.ready) return <div className="page"><CaseHead id={id} /><Skeleton label="Loading the packet" /></div>;
  const kind = c.denial_notice_date ? "appeal" : c.urgency === "expedited" ? "expedited" : "standard";
  const need = approvalAction(kind, settings.physicianReview), allowed = can(role, need), e = eligibility(c);
  const block = submissionBlock(c, a, settings) ?? (cs.draft ? (checkDraft(id, cs.draft, s.docs).passed ? null : "The Checker rejected this draft.") : "Accept evidence to begin. There is no draft yet.");
  const why = block ?? (allowed ? null : `${need === "submit_standard" ? "A coordinator" : "A physician"} must approve this ${kind === "standard" ? "request" : kind === "appeal" ? "appeal" : "expedited request"}. You are using the ${ROLE_NAMES[role]} role.`);
  const ref = `SYN-${id.slice(3)}`;
  const submit = () => {
    if (why) return;
    const at = fmtMoment(NOW_MS), word = kind === "appeal" ? "Appeal submitted (Synthetic)" : "Submitted (Synthetic)";
    s.setCase(id, { status: word, approval: { role, at, kind }, messages: [...cs.messages, { from: "Clinic", text: `${kind === "appeal" ? "Appeal" : "Packet"} sent with ${cs.draft!.sentences.length} cited lines.`, at }, { from: "Payer (Synthetic)", text: `Received, reference ${ref}`, at }] }, { action: kind === "appeal" ? "approve_appeal" : "approve_and_submit", check: "passed", old_value: cs.status, new_value: word });
  };
  const send = () => {
    const bad = guardText(text) ?? (text.trim() ? null : "Write a message first.");
    if (bad) return setMsg(bad);
    s.setCase(id, { messages: [...cs.messages, { from: "Clinic", text: text.trim(), at: fmtMoment(NOW_MS) }] }, { action: "message_payer" }); setText(""); setMsg("Added to the thread. Nothing left this browser.");
  };
  return (
    <div className="page narrow"><CaseHead id={id} />
      {cs.approval ? <div className="stamp" data-testid="stamp"><b>Approved by {ROLE_NAMES[cs.approval.role]}</b><span>{cs.approval.at}</span></div>
        : <Card title="Human approval"><ul className="plain checks"><li><Tag s={e.ok ? "pass" : "fail"} label={e.text} /></li><li><Tag s={a.readiness >= settings.threshold ? "pass" : "fail"} label={`Readiness ${a.readiness}, threshold ${settings.threshold}`} /></li><li><Tag s={cs.check?.passed ? "pass" : cs.draft ? "fail" : "none"} label={cs.check?.passed ? "Every quote matches its document" : cs.draft ? "Checker found errors" : "No draft yet"} /></li></ul>
            <div className="actions"><Button kind="primary" disabled={!!why} describedBy="need" onClick={submit}>Approve and submit</Button><p id="need">{why ?? "Read the letter below. Your approval is recorded."}</p></div>{!cs.draft && <Button href={`/app/case/${id}`}>Back to the evidence</Button>}</Card>}
      {cs.draft && <Letter draft={cs.draft} path={cs.draftPath} check={cs.check} title={kind === "appeal" ? "Appeal draft" : "Letter of medical necessity"} />}
      <Card title="Payer thread" id="thread">
        {!cs.messages.length ? <p>No messages yet. The thread starts when a person approves the packet.</p> : <ol className="msgs">{cs.messages.map((m, i) => <li key={i} className={m.from === "Clinic" ? "" : "payer"}><b>{m.from}</b><p>{m.text}</p><small>{m.at}</small></li>)}</ol>}
        {!!cs.messages.length && can(role, "message_payer") && <div className="reply"><label>Reply, Synthetic data only <input value={text} maxLength={4000} onChange={(x) => setText(x.target.value)} /></label><Button onClick={send}>Add reply</Button><span role="status">{msg}</span></div>}
        <p className="hint">One thread per case. No real payer is contacted.</p>
      </Card>
      {cs.approval && <Button href="/audit">See the log</Button>}
    </div>
  );
}

export function PatientUpdate({ id }: { id: string }) {
  const s = useCase(id), lang = s.state?.lang ?? "en", t = (k: Key) => tr(lang, k), { c, cs } = s, d = deadline(c), e = eligibility(c);
  if (!s.ready) return <div className="page"><CaseHead id={id} /><Skeleton label="Loading the letter" /></div>;
  const key: Key = cs.approval ? "stSent" : !e.ok ? "stStop" : c.denial_notice_date ? "stDenied" : cs.draft ? "stReady" : "stWork";
  const svc: Key = c.service_code === "72148" ? "svcMri" : c.service_code === "27447" ? "svcKnee" : "svcDrug", order = `DOC-${id.slice(3)}-O`;
  const lines: [string, string][] = [[`${t("request")} ${t(svc)}.`, order], [t(key), "status"], ...(e.ok ? [[`${t(c.denial_notice_date ? "dueAppeal" : "due")} ${localDate(lang, d.label)}.`, d.rule_id] as [string, string]] : [])];
  return (
    <div className="page narrow"><CaseHead id={id} />
      <article className="letter patient" data-testid="patient-letter" lang={lang}><h2>{t("letterTitle")}</h2><p>{t("hello")}</p>{lines.map(([x]) => <p key={x}>{x}</p>)}<p>{t("next")}</p><p>{t("bye")}<br />{t("team")}</p><p className="hint">{t("synthetic")}. {t("note")}</p>{lang === "es" && <p className="hint"><Icon name="gap" /> {t("unreviewed")}</p>}</article>
      <details><summary>{t("sources")}</summary><ul className="plain">{lines.map(([x, r]) => <li key={x}>{x} <Chip>{r}</Chip></li>)}</ul></details>
    </div>
  );
}
