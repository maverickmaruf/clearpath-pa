"use client";
import { useEffect, useRef, useState } from "react";
import { CODE_NAMES, eligibility, extract, goldCard, assess, getRule, isInstruction, RETIRED, rulesFor, sentencesFor, submissionBlock } from "@/lib/engine";
import { guardText, MAX_TEXT } from "@/lib/guard";
import { can, ROLE_NAMES } from "@/lib/perm";
import type { Doc, Status } from "@/lib/types";
import { CaseHead, Letter, Meter } from "./CaseParts";
import { useCase } from "./Store";
import { Thread } from "./Thread";
import { Button, Card, Icon, Notice, Skeleton } from "./ui";

export function CaseView({ id }: { id: string }) {
  const s = useCase(id), { c, cs, a, docs, settings, role, ready } = s;
  const [busy, setBusy] = useState(""), [shown, setShown] = useState(false), started = useRef(false);
  useEffect(() => { if (ready && !started.current && !cs.findings) { started.current = true; s.analyze(id); } }, [ready, cs.findings, id, s]);
  if (!ready || !cs.findings) return <div className="page"><CaseHead id={id} /><Skeleton label="Checking 5 criteria" /></div>;

  const run = async (name: string, fn: () => Promise<unknown>) => { setBusy(name); try { await fn(); } finally { setBusy(""); } };
  const e = eligibility(c), gold = goldCard(c), order = docs.filter((d) => /Diagnosis code/.test(d.text)).at(-1);
  const code = order?.text.match(/Diagnosis code ([A-Z]\d{2}(?:\.\d{1,4})?)/)?.[1] ?? c.diagnosis_code;
  const retired = RETIRED[code], drug = c.service_code.startsWith("J");
  const open = a.lines.filter((l) => l.state === "met" && !cs.accepted.includes(l.rule.rule_id));
  const block = !cs.eligChecked ? "Check eligibility first." : submissionBlock(c, a, settings) ?? (!cs.draft ? "Draft the packet first." : null);
  const work = can(role, "attach_sample"), draftOk = can(role, "draft");
  const type = c.denial_notice_date ? "appeal" : "packet";

  const checkElig = () => s.setCase(id, { eligChecked: true, status: e.ok ? cs.status : e.stop === "coverage" ? "Stopped: coverage" : "Stopped: PA not required" }, { action: "check_eligibility", agent: "Rule engine", mode: "fixed rule", new_value: e.ok ? "active" : e.stop! });
  const accept = (ids: string[]) => s.setCase(id, { accepted: [...new Set([...cs.accepted, ...ids])] }, { action: "accept_evidence", new_value: ids.join(" ") });
  const chooseCode = (next: string) => {
    const doc: Doc = { document_id: `DOC-${id.slice(3)}-C${cs.extraDocs.length + 1}`, case_id: id, type: "code correction", date: "2027-01-04", author_role: ROLE_NAMES[role], text: `Synthetic. Code corrected by ${ROLE_NAMES[role]}. Diagnosis code ${next}.` };
    run("code", () => s.analyze(id, { extraDocs: [...cs.extraDocs, doc], draft: null, check: null, status: "Evidence ready" }, `choose_code ${code} to ${next}`));
  };

  const primary = (() => {
    if (id === "PA-1001" && !cs.attached.length) return <Button kind="primary" disabled={!work || !!busy} onClick={() => run("attach", () => s.analyze(id, { attached: ["DOC-1001-B"], draft: null, check: null, status: "Evidence ready" }, "attach_sample DOC-1001-B"))}>Attach Synthetic PT note</Button>;
    if (!e.ok && !cs.eligChecked || drug && !cs.eligChecked) return <Button kind="primary" onClick={checkElig}>Check eligibility</Button>;
    if (!e.ok || drug) return null;
    if (c.case_id === "PA-1009" && !cs.analyzed) return <Button kind="primary" disabled={!!busy} onClick={() => run("analyze", () => s.analyze(id, { analyzed: true }, "analyze_note"))}>Analyze note</Button>;
    if (retired && !cs.codesChecked) return <Button kind="primary" onClick={() => s.setCase(id, { codesChecked: true }, { action: "check_codes", new_value: `${code} retired` })}>Check codes</Button>;
    if (a.flag && !cs.waiver) return can(role, "confirm_clinical")
      ? <Button kind="primary" onClick={() => s.setCase(id, { waiver: true, status: "Red flag confirmed" }, { action: "confirm_red_flag", new_value: "R-LMR-01 R-LMR-02 waived" })}>Confirm red flag</Button>
      : <Button kind="primary" onClick={() => s.update((x) => ({ ...x, role: "physician" }))}>Switch to Physician role</Button>;
    if (open.length && draftOk) return <Button kind="primary" onClick={() => accept(open.map((l) => l.rule.rule_id))}>Accept all met evidence</Button>;
    if (!shown && cs.accepted.length && !cs.approval) return <Button kind="primary" disabled={!!busy || !draftOk} onClick={() => run("draft", async () => { await s.draft(id, type); setShown(true); })}>{type === "appeal" ? "Build appeal" : "Draft packet"}</Button>;
    if (!cs.accepted.length) return null;
    return <Button kind="primary" href={`/app/case/${id}/review`}>Open review</Button>;
  })();

  const before = id === "PA-1009" ? assess(rulesFor(c, settings.disabled), extract(rulesFor(c, settings.disabled), docs.map((d) => ({ ...d, text: sentencesFor([d]).clean.map((x) => x.text).join(" ") })))).readiness : 0;
  return (
    <div className="page">
      <CaseHead id={id} />
      {a.scored && <Meter readiness={a.readiness} risk={a.risk} band={a.band} threshold={settings.threshold} />}

      <div className="actions">{primary}{!cs.eligChecked && e.ok && !drug && <Button onClick={checkElig}>Check eligibility</Button>}<Button href={`/app/case/${id}/rehearsal`}>Rehearse denial</Button></div>
      {!work && role !== "physician" && <p className="hint">The Operations manager role can read this case but cannot change it.</p>}

      {cs.eligChecked && <Notice icon={e.ok ? "check" : "stop"} gap={!e.ok}><b>{e.text}</b>{e.stop === "coverage" && <p>The service is planned after coverage ends. Confirm new coverage before more work.</p>}</Notice>}
      {a.flag && <Notice icon="gap" gap={!cs.waiver}><b>{cs.waiver ? "Red flag confirmed by a physician." : "Red flag found. A physician must review it now."}</b><p>{a.flag.rule_id} can waive R-LMR-01 and R-LMR-02. The physician should consider expedited status. This app does not diagnose.</p></Notice>}
      {drug && <Notice icon="clock"><b>Not covered by CMS-0057-F</b><p>Its decision timeframes exclude drugs. This case uses the plan&apos;s Synthetic drug timeline, rule D-DRUG.</p></Notice>}
      {gold && <Notice icon="shield" gap={!gold.eligible}><b>{gold.text}</b> <code>D-TX-GOLD</code></Notice>}
      {retired && cs.codesChecked && <Card title={`${code} is retired. Choose the code the chart supports.`} tone="gap"><p>The app does not choose for you. Ask the ordering physician if the note is not clear.</p><div className="actions">{retired.map((x) => <Button key={x} disabled={!!busy || (!work && role !== "physician")} onClick={() => chooseCode(x)}>{x}: {CODE_NAMES[x]}</Button>)}</div></Card>}
      {cs.analyzed && !!cs.quarantined.length && <Notice icon="shield" gap id="guard"><b>Untrusted instruction ignored</b><p>Quarantined sentence: <q data-testid="quarantined">{cs.quarantined[0].text}</q> <span className="chip">{cs.quarantined[0].document_id}</span></p><p>Rule result unchanged: readiness <b>{before}</b> without the sentence, <b>{a.readiness}</b> with it.</p></Notice>}

      {busy === "draft" && <Skeleton rows={6} label="Writing the draft" />}
      {shown && cs.draft && <Letter draft={cs.draft} path={cs.draftPath} check={cs.check} title={type === "appeal" ? "Appeal draft" : "Letter of medical necessity"} />}
      {!shown && !cs.accepted.length && a.scored && <p className="hint">Accept evidence to begin a draft.</p>}

      {a.scored ? <Thread lines={a.lines} flag={a.flag} docs={docs} accepted={cs.accepted} quarantined={cs.analyzed ? cs.quarantined : []} onAccept={draftOk ? (r) => accept([r]) : undefined} extra={(rid) => rid === "R-LMR-RF" ? null : <Correct id={id} rule={rid} />} />
        : <Manual docs={docs} />}
      <p className="hint">Rules: <b>Synthetic payer policy</b>. Path: {cs.path}. Readiness adds the weights of met or waived criteria. Risk points are 5 plus the unmet weights.</p>

      <Card title="Submit"><div className="actions"><Button disabled={!!block || !!cs.approval} describedBy="why" href={block || cs.approval ? undefined : `/app/case/${id}/review`}>Submit</Button><p id="why" data-testid="block">{cs.approval ? "Already submitted." : block ? `Submit is off: ${block}` : "Ready for human approval on the review page."}</p></div></Card>
      {(work || role === "physician") && <AddNote id={id} />}
    </div>
  );
}

function Manual({ docs }: { docs: Doc[] }) {
  return <Card title="Manual checklist"><p>No Synthetic rule set covers this service, so there is no score.</p><ul className="plain">{["Read the plan's current drug policy.", "Confirm the diagnosis and dose with the physician.", "Confirm site of care and any step therapy.", "Record the plan's own decision date."].map((x) => <li key={x}><label><input type="checkbox" /> {x}</label></li>)}</ul>{docs.map((d) => <p key={d.document_id}><span className="chip">{d.document_id}</span> {d.text}</p>)}</Card>;
}

function Correct({ id, rule }: { id: string; rule: string }) {
  const s = useCase(id), [status, setStatus] = useState<Status>("unmet"), [src, setSrc] = useState(""), [why, setWhy] = useState(""), [err, setErr] = useState("");
  const list = sentencesFor(s.docs).clean, doctor = can(s.role, "confirm_clinical");
  if (!doctor && !can(s.role, "draft")) return null;
  const go = () => {
    const bad = guardText(why);
    if (bad) return setErr(bad);
    if (!why.trim() || why.length > 140) return setErr("Write a reason of up to 140 characters.");
    if (status === "met" && !doctor) return setErr("Only a physician can mark a clinical finding as met.");
    const x = list[Number(src)];
    if (status === "met" && (src === "" || !x)) return setErr("Choose the source sentence.");
    if (isInstruction(why)) return setErr("Write a clinical or records reason.");
    s.correct(id, rule, { status, document_id: src !== "" && x ? x.document_id : "no source", quote: src !== "" && x ? x.text : "", why, role: s.role });
  };
  return <details className="correct"><summary>Correct this finding</summary>
    <label>Result <select value={status} onChange={(e) => setStatus(e.target.value as Status)}><option value="unmet">Gap</option><option value="conflict">Conflict</option><option value="met">Met</option></select></label>
    <label>Source sentence <select value={src} onChange={(e) => setSrc(e.target.value)}><option value="">no source</option>{list.map((x, i) => <option key={i} value={i}>{x.document_id}: {x.text}</option>)}</select></label>
    <label>Reason <input value={why} maxLength={200} onChange={(e) => setWhy(e.target.value)} /></label>
    {err && <p className="gap-text" role="alert"><Icon name="gap" /> {err}</p>}<Button onClick={go}>Save correction</Button><small>{getRule(rule)?.fix}</small></details>;
}

function AddNote({ id }: { id: string }) {
  const s = useCase(id), [text, setText] = useState(""), [msg, setMsg] = useState("");
  const add = async () => {
    const bad = guardText(text) ?? (text.trim() ? null : "Write a note first.") ?? (s.cs.extraDocs.length >= 10 ? "This demo holds 10 extra notes per case." : null);
    if (bad) return setMsg(bad);
    const doc: Doc = { document_id: `DOC-${id.slice(3)}-X${s.cs.extraDocs.length + 1}`, case_id: id, type: "added note", date: "2027-01-04", author_role: ROLE_NAMES[s.role], text: `Synthetic. ${text.trim()}`.slice(0, MAX_TEXT) };
    setMsg("Checking 5 criteria"); await s.analyze(id, { extraDocs: [...s.cs.extraDocs, doc], draft: null, check: null }, `add_note ${doc.document_id}`); setText(""); setMsg(`${doc.document_id} added and checked.`);
  };
  return <details className="add"><summary>Add a Synthetic note</summary><label>Note text, Synthetic data only <textarea rows={4} maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} /></label><div className="actions"><Button onClick={add}>Add note</Button><span role="status">{msg}</span></div></details>;
}
