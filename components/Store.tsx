"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { assess, CASES, DEFAULTS, docsFor, extract, getCase, PROMPT_VERSION, RULES, rulesFor, sentencesFor } from "@/lib/engine";
import { checkDraft, checkFindings } from "@/lib/checker";
import { writeLetter, writeObjection } from "@/lib/writer";
import { chain } from "@/lib/sha";
import type { AuditEvent, CaseState, CheckResult, Correction, Doc, Draft, Finding, Path, Role, Settings } from "@/lib/types";
import type { Lang } from "@/lib/i18n";

const KEY = "clearpath-pa-v1";
export interface State { role: Role; lang: Lang; cases: Record<string, CaseState>; settings: Settings; audit: AuditEvent[]; tour: boolean }
const fresh = (): State => ({ role: "coordinator", lang: "en", cases: {}, settings: { ...DEFAULTS, disabled: [] }, audit: [], tour: true });

export function initialCase(id: string): CaseState {
  const c = getCase(id)!;
  const s: CaseState = { attached: [], extraDocs: [], findings: null, path: null, quarantined: [], eligChecked: false, analyzed: false, codesChecked: false, accepted: [], corrections: {}, waiver: false, draft: null, draftPath: null, check: null, status: c.status, approval: null, messages: [] };
  if (!c.seeded) return s;
  const rules = rulesFor(c), docs = docsFor(id), findings = extract(rules, docs);
  const draft = c.denial_notice_date ? null : writeLetter(c, "packet", rules, findings);
  return { ...s, findings, path: "offline extractor", eligChecked: true, accepted: findings.filter((f) => f.status === "met").map((f) => f.rule_id), draft, draftPath: draft ? "offline extractor" : null, check: draft ? checkDraft(id, draft, docs) : null };
}

type LogInput = Partial<Omit<AuditEvent, "n" | "time" | "prev_hash" | "hash">> & { action: string };
const versions = (id: string) => { const c = getCase(id); return c ? rulesFor(c).map((r) => `${r.rule_id}@${r.version}`).join(" ") : ""; };
function append(s: State, e: LogInput): State {
  return { ...s, audit: chain(s.audit, { time: new Date().toISOString(), case_id: "-", agent: "-", mode: "-", prompt_version: "-", rule_versions: "-", duration_ms: 0, check: "-", role: s.role, old_value: "", new_value: "", ...e }) };
}

function load(): { state: State; broken: boolean } {
  let state = fresh(), broken = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (!p.cases || !Array.isArray(p.audit) || !p.settings) throw new Error("shape"); state = { ...state, ...p }; }
  } catch { broken = true; }
  if (new URLSearchParams(location.search).get("reset") === "1") {
    const id = location.pathname.match(/PA-10\d\d/)?.[0];
    const cases = { ...state.cases };
    if (id) delete cases[id];
    state = append({ ...state, cases, role: "coordinator", lang: "en", settings: { ...DEFAULTS, disabled: [] } }, { action: "reset_case", case_id: id ?? "-" });
    save(state);
    history.replaceState(history.state, "", location.pathname);
  }
  return { state, broken };
}
function save(s: State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: keep working in memory */ } }

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`);
  return r.json();
}
export { post };

function useStoreValue() {
  const [state, setState] = useState<State | null>(null);
  const [mode, setMode] = useState("Offline extractor");
  const ref = useRef<State | null>(null);
  useEffect(() => {
    const { state } = load();
    ref.current = state; setState(state);
    fetch("/api/status").then((r) => r.json()).then((d) => setMode(d.mode)).catch(() => {});
  }, []);
  useEffect(() => { document.documentElement.lang = state?.lang ?? "en"; }, [state?.lang]);

  const update = useCallback((fn: (s: State) => State) => {
    if (!ref.current) return;
    const next = fn(ref.current);
    ref.current = next; save(next); setState(next);
  }, []);
  const log = useCallback((e: LogInput) => update((s) => append(s, e)), [update]);
  const caseOf = useCallback((id: string) => ref.current?.cases[id] ?? initialCase(id), []);
  const setCase = useCallback((id: string, patch: Partial<CaseState>, e?: LogInput) => update((s) => {
    const next = { ...s, cases: { ...s.cases, [id]: { ...(s.cases[id] ?? initialCase(id)), ...patch } } };
    return e ? append(next, { case_id: id, rule_versions: versions(id), ...e }) : next;
  }), [update]);

  /** Evidence Agent. Order: live model, one repair, offline extractor, manual checklist. */
  const analyze = useCallback(async (id: string, patch: Partial<CaseState> = {}, action = "check_criteria") => {
    const c = getCase(id)!, s = ref.current!, cs = { ...caseOf(id), ...patch }, rules = rulesFor(c, s.settings.disabled), docs = docsFor(id, cs.attached, cs.extraDocs), t0 = performance.now();
    let r: { findings: Finding[]; path: Path; check: CheckResult };
    if (!s.settings.ai) r = { findings: [], path: "manual checklist", check: { passed: true, errors: [] } };
    else try { r = await post("/api/evidence", { case_id: id, attached: cs.attached, extraDocs: cs.extraDocs, disabled: s.settings.disabled }); }
    catch { const findings = extract(rules, docs); r = { findings, path: "offline extractor", check: checkFindings(id, { case_id: id, findings }, rules, docs) }; }
    if (!r.check.passed) r = { ...r, findings: [], path: "manual checklist" };
    const now = caseOf(id);
    const accepted = now.accepted.filter((rid) => { const a = now.findings?.find((f) => f.rule_id === rid), b = r.findings.find((f) => f.rule_id === rid); return b?.status === "met" && a?.quote === b.quote; });
    setCase(id, { ...patch, findings: r.findings, path: r.path, quarantined: sentencesFor(docs).quarantined, accepted }, { action, agent: "Evidence Agent", mode: r.path, prompt_version: PROMPT_VERSION, duration_ms: Math.round(performance.now() - t0), check: r.check.passed ? "passed" : r.check.errors.map((e) => e.code).join(" ") });
  }, [caseOf, setCase]);

  /** Packet Agent. Drafts only; it cannot submit. */
  const draft = useCallback(async (id: string, type: "packet" | "appeal" | "rehearsal"): Promise<Draft> => {
    const c = getCase(id)!, s = ref.current!, cs = caseOf(id), rules = rulesFor(c, s.settings.disabled), docs = docsFor(id, cs.attached, cs.extraDocs), t0 = performance.now();
    const all = cs.findings ?? extract(rules, docs);
    const findings = type === "rehearsal" ? all : all.filter((f) => cs.accepted.includes(f.rule_id) || f.rule_id === "R-LMR-RF" || f.status !== "met");
    let r: { draft: Draft; path: Path; check: CheckResult };
    const local = () => { const d = type === "rehearsal" ? writeObjection(c, rules, findings, cs.corrections, cs.waiver).draft : writeLetter(c, type, rules, findings, cs.corrections, cs.waiver); return { draft: d, path: "offline extractor" as Path, check: checkDraft(id, d, docs) }; };
    if (!s.settings.ai) r = { ...local(), path: "manual checklist" };
    else try { r = await post("/api/draft", { case_id: id, draft_type: type, attached: cs.attached, extraDocs: cs.extraDocs, disabled: s.settings.disabled, findings, corrections: cs.corrections, waiver: cs.waiver }); }
    catch { r = local(); }
    const e: LogInput = { action: `draft_${type}`, agent: "Packet Agent", mode: r.path, prompt_version: PROMPT_VERSION, duration_ms: Math.round(performance.now() - t0), check: r.check.passed ? "passed" : r.check.errors.map((x) => x.code).join(" ") };
    if (type === "rehearsal") log({ case_id: id, rule_versions: versions(id), ...e });
    else setCase(id, { draft: r.draft, draftPath: r.path, check: r.check, approval: null }, e);
    return r.draft;
  }, [caseOf, log, setCase]);

  const correct = useCallback((id: string, rule: string, c: Correction) => {
    const cs = caseOf(id), old = cs.corrections[rule]?.status ?? cs.findings?.find((f) => f.rule_id === rule)?.status ?? "unmet";
    setCase(id, { corrections: { ...cs.corrections, [rule]: c }, accepted: c.status === "met" ? [...new Set([...cs.accepted, rule])] : cs.accepted.filter((x) => x !== rule), draft: null, check: null }, { action: "correct_finding", old_value: `${rule} ${old}`, new_value: `${rule} ${c.status}` });
  }, [caseOf, setCase]);

  const reset = useCallback(() => { localStorage.removeItem(KEY); const s = append({ ...fresh(), role: ref.current?.role ?? "coordinator", tour: false }, { action: "reset_demo" }); ref.current = s; save(s); setState(s); }, []);
  const wipe = useCallback(() => { localStorage.removeItem(KEY); const s = fresh(); ref.current = s; setState(s); }, []);
  return { state, ready: !!state, mode: state && !state.settings.ai ? "AI off, manual checklist" : mode, update, log, caseOf, setCase, analyze, draft, correct, reset, wipe };
}
type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) { return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>; }
export const useStore = () => useContext(Ctx)!;

export function assessCase(id: string, cs: CaseState | undefined, settings: Settings) {
  const c = getCase(id)!, s = cs ?? initialCase(id), rules = rulesFor(c, settings.disabled);
  const findings = s.findings ?? extract(rules, docsFor(id, s.attached, s.extraDocs));
  return assess(rules, findings, s.corrections, s.waiver);
}
export function useCase(id: string) {
  const store = useStore(), { state } = store;
  const cs = useMemo(() => state?.cases[id] ?? initialCase(id), [state, id]);
  const settings = state?.settings ?? DEFAULTS;
  const a = useMemo(() => assessCase(id, cs, settings), [id, cs, settings]);
  const docs: Doc[] = useMemo(() => docsFor(id, cs.attached, cs.extraDocs), [id, cs.attached, cs.extraDocs]);
  return { ...store, c: CASES.find((x) => x.case_id === id)!, cs, a, docs, settings, role: state?.role ?? ("coordinator" as Role), rules: RULES };
}
