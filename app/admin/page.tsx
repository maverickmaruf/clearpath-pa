"use client";
import { useState } from "react";
import { CASES, RULES, SERVICES, submissionBlock } from "@/lib/engine";
import { can, ROLE_NAMES } from "@/lib/perm";
import type { Settings } from "@/lib/types";
import { assessCase, useStore } from "@/components/Store";
import { Button, Card, Notice, Page, Skeleton, Table } from "@/components/ui";

export default function Admin() {
  const s = useStore(), { state } = s, [msg, setMsg] = useState("");
  if (!state) return <Page title="Admin"><Skeleton label="Loading settings" /></Page>;
  const { settings, role } = state, ok = can(role, "change_settings");
  const set = (patch: Partial<Settings>, name: string, before: string, after: string) => {
    if (!ok || before === after) return;
    s.update((x) => ({ ...x, settings: { ...x.settings, ...patch } }));
    s.log({ action: name, old_value: before, new_value: after });
    setMsg(`Saved: ${name.replaceAll("_", " ")}, ${before} to ${after}.`);
  };
  const toggleRule = (id: string) => {
    const off = settings.disabled.includes(id);
    set({ disabled: off ? settings.disabled.filter((x) => x !== id) : [...settings.disabled, id] }, "change_rule", `${id} ${off ? "off" : "on"}`, `${id} ${off ? "on" : "off"}`);
  };
  const onoff = (b: boolean) => (b ? "on" : "off");
  const recent = state.audit.filter((e) => e.action.startsWith("change_") || e.action === "reset_demo").slice(-5).reverse();
  return (
    <Page title="Admin" lead="Changes apply to every case at once and go to the audit trail.">
      {!ok && <Notice icon="shield" gap><b>You are using the {ROLE_NAMES[role]} role.</b><p>Only the Operations manager can change settings.</p><Button kind="primary" href="/demo-admin">Switch to Operations manager</Button></Notice>}
      <p role="status" className="ok">{msg}</p>
      <Card title="Submission settings">
        <label className="field" style={{ flexWrap: "wrap" }}><span>Readiness threshold: <b className="num" data-testid="threshold">{settings.threshold}</b> of 100. Default 85.</span>
          <input type="range" min={60} max={100} step={5} value={settings.threshold} disabled={!ok} onChange={(e) => set({ threshold: Number(e.target.value) }, "change_threshold", String(settings.threshold), e.target.value)} /></label>
        <label className="field"><input type="checkbox" checked={settings.ai} disabled={!ok} onChange={() => set({ ai: !settings.ai }, "change_ai", onoff(settings.ai), onoff(!settings.ai))} /><span>AI help. When off, new checks use the manual checklist.</span></label>
        <label className="field"><input type="checkbox" checked={settings.physicianReview} disabled={!ok} onChange={() => set({ physicianReview: !settings.physicianReview }, "change_physician_review", onoff(settings.physicianReview), onoff(!settings.physicianReview))} /><span>Physician review for standard requests. Expedited requests and appeals always need a physician.</span></label>
      </Card>
      <Card title="Synthetic payer policy rules">
        {RULES.filter((r) => r.kind !== "deadline" && r.rule_id.startsWith("R-")).map((r) => (
          <label className="field" key={r.rule_id}><input type="checkbox" aria-label={`Rule ${r.rule_id}`} checked={!settings.disabled.includes(r.rule_id)} disabled={!ok} onChange={() => toggleRule(r.rule_id)} /><span><code>{r.rule_id}</code> {r.criterion}<small> {r.weight ? `Weight ${r.weight}.` : ""} Version {r.version}.</small></span></label>
        ))}
        <p className="hint">When a rule is off, the other weights scale up to 100.</p>
      </Card>
      <Card title="Cases after your settings">
        <Table label="Recalculated cases" head={["Case", "Service", "Readiness", "Risk points", "Submission"]} rows={CASES.map((c) => {
          const a = assessCase(c.case_id, state.cases[c.case_id], settings);
          return [<a key="a" href={`/app/case/${c.case_id}`}>{c.case_id}</a>, SERVICES[c.service_code], a.scored ? a.readiness : "Not scored", a.scored ? `${a.risk}, ${a.band}` : "Not scored", submissionBlock(c, a, settings) ?? "Open to human approval"];
        })} />
      </Card>
      <Card title="Recent changes">
        {recent.length ? <ul className="plain">{recent.map((e) => <li key={e.n}>{e.action.replaceAll("_", " ")}{e.old_value && `: ${e.old_value} to ${e.new_value}`} <small>{ROLE_NAMES[e.role as "admin"] ?? e.role}, {e.time.slice(0, 19).replace("T", " ")} UTC</small></li>)}</ul> : <p>No events yet</p>}
        <div className="actions"><Button href="/audit">Open the audit trail</Button><Button onClick={() => { s.reset(); setMsg("Demo reset."); }}>Reset demo</Button></div>
      </Card>
    </Page>
  );
}
