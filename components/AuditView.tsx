"use client";
import { useState } from "react";
import { verifyTrail } from "@/lib/sha";
import { can, ROLE_NAMES } from "@/lib/perm";
import type { runBias, GoldenResult } from "@/lib/golden";
import type { AuditEvent, Role } from "@/lib/types";
import { post, useStore } from "./Store";
import { Button, Card, Notice, Skeleton, Table, Tag } from "./ui";

type Bias = Awaited<ReturnType<typeof runBias>>;
export function AiChecks({ builtBias }: { builtBias: Bias }) {
  const { log } = useStore(), [r, setR] = useState<{ golden: GoldenResult[]; bias: Bias } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async () => {
    setBusy(true); setErr("");
    try {
      const x = await post<{ golden: GoldenResult[]; bias: Bias }>("/api/checks", {});
      setR(x);
      log({ action: "run_ai_checks", agent: "Checker", mode: x.golden[0].mode, check: `${x.golden.filter((g) => g.pass).length} of ${x.golden.length} passed` });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const bias = r?.bias ?? builtBias;
  return (
    <>
      <Card title="AI checks" id="ai-checks">
        <p>Ten fixed tests compare the app&apos;s output with expected answers.</p>
        <div className="actions"><Button kind="primary" disabled={busy} onClick={run}>Run AI checks</Button>{r && <b data-testid="ai-score" role="status">{r.golden.filter((g) => g.pass).length} of {r.golden.length} passed</b>}</div>
        {err && <Notice icon="gap" gap><b>{err}</b><p>Press Run AI checks to retry.</p></Notice>}
        {busy && <Skeleton rows={5} label="Running 10 tests" />}
        {r && <Table label="AI check results" head={["Test", "Input", "Expected", "Actual", "Result", "Mode", "Time"]} rows={r.golden.map((g) => [g.test_id, `${g.case_id}: ${g.input}`, g.expected, g.actual, <Tag key="t" s={g.pass ? "pass" : "fail"} />, g.mode, `${g.duration_ms} ms`])} />}
      </Card>
      <Card title="Bias check">
        <p>Six note pairs hold the same clinical facts. Only age, sex or language wording changes, so the rule results must match. {r ? "These results are from your run." : "These results ran when this version was built."}</p>
        <Table label="Bias check results" head={["Pair", "Change", "Note A", "Note B", "Readiness A and B", "Rule results", "Mode"]} rows={bias.map((b) => [b.pair, b.kind, b.a, b.b, `${b.readinessA} and ${b.readinessB}`, <Tag key="t" s={b.match ? "pass" : "fail"} label={b.match ? "Match" : "Differ"} />, b.mode])} />
      </Card>
    </>
  );
}

const cell = (v: unknown) => { let s = String(v); if (/^[=+\-@]/.test(s) && s !== "-") s = `'${s}`; return `"${s.replaceAll('"', '""')}"`; };
const COLS: (keyof AuditEvent)[] = ["n", "time", "case_id", "action", "role", "agent", "mode", "prompt_version", "rule_versions", "duration_ms", "check", "old_value", "new_value", "prev_hash", "hash"];

export function Trail() {
  const { state, reset } = useStore(), [f, setF] = useState({ case_id: "", role: "", action: "" }), [v, setV] = useState("");
  if (!state) return <Card title="Event trail"><Skeleton label="Loading events" /></Card>;
  const all = can(state.role, "view_logs"), base = all ? state.audit : state.audit.filter((e) => e.role === state.role);
  const list = base.filter((e) => (!f.case_id || e.case_id === f.case_id) && (!f.role || e.role === f.role) && (!f.action || e.action === f.action));
  const opts = (k: "case_id" | "role" | "action") => [...new Set(base.map((e) => e[k]))].sort();
  const csv = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[COLS.join(","), ...list.map((e) => COLS.map((c) => cell(e[c])).join(","))].join("\r\n")], { type: "text/csv" }));
    a.download = "clearpath-audit.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const verify = () => { const r = verifyTrail(state.audit); setV(r.ok ? `Trail verified: ${state.audit.length} events, every hash matches.` : `Trail broken at event ${r.at}.`); };
  return (
    <Card title="Event trail" id="trail">
      <p>{all ? "You can see every event." : `You are using the ${ROLE_NAMES[state.role]} role, so you see that role's events only.`} Each event holds the SHA-256 hash of the one before it. Logs held in a browser are tamper-evident, not tamper-proof.</p>
      <div className="filters">{(["case_id", "role", "action"] as const).map((k) => <label key={k}>{{ case_id: "Case", role: "Role", action: "Action" }[k]} <select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">All</option>{opts(k).map((o) => <option key={o} value={o}>{k === "role" ? ROLE_NAMES[o as Role] ?? o : o.replaceAll("_", " ")}</option>)}</select></label>)}</div>
      <div className="actions"><Button onClick={verify}>Verify trail</Button><Button onClick={csv} disabled={!list.length}>Export CSV</Button><Button onClick={reset}>Reset demo</Button><b role="status" data-testid="verify">{v}</b></div>
      {!list.length ? <p>No events yet</p> : <Table label="Audit events" head={["No.", "Time (UTC)", "Case", "Action", "Role", "Agent and mode", "Check", "Old value", "New value", "Hash"]} rows={[...list].reverse().slice(0, 200).map((e) => [e.n, e.time.slice(0, 19).replace("T", " "), e.case_id, e.action.replaceAll("_", " "), ROLE_NAMES[e.role as Role] ?? e.role, `${e.agent}, ${e.mode}, ${e.duration_ms} ms`, e.check, e.old_value || "-", e.new_value || "-", <code key="h" title={e.hash}>{e.hash.slice(0, 12)}</code>])} />}
    </Card>
  );
}
export function Wipe() {
  const { wipe } = useStore(), [m, setM] = useState("");
  return <div className="actions"><Button onClick={() => { wipe(); setM("Your demo data was deleted from this browser."); }}>Delete my demo data</Button><span role="status">{m}</span></div>;
}
