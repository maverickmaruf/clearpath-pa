"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { deadline, PLANS, SERVICES } from "@/lib/engine";
import { fmtDate, left } from "@/lib/time";
import { tr, type Key } from "@/lib/i18n";
import type { CheckResult, Draft } from "@/lib/types";
import { useCase, useStore } from "./Store";
import { Chip, Icon, Tag } from "./ui";

export function CaseHead({ id }: { id: string }) {
  const { c, cs, state } = useCase(id), path = usePathname(), d = deadline(c), lang = state?.lang ?? "en";
  const base = `/app/case/${id}`;
  const tabs: [Key, string][] = [["tabCase", base], ["tabRehearsal", `${base}/rehearsal`], ["tabReview", `${base}/review`], ["tabUpdate", `${base}/patient-update`]];
  const l = left(d.at);
  return (
    <header className="case-head">
      <Link href="/app/queue" className="back">{tr(lang, "back")}</Link>
      <h1>{SERVICES[c.service_code]} <span className="case-id">{id}</span></h1>
      <p className="facts"><span>Synthetic</span><span>{c.patient_alias}</span><span>{PLANS[c.plan_type]}</span><span>{c.service_code.startsWith("J") ? "HCPCS" : "CPT"} {c.service_code}</span><span>Service {fmtDate(c.service_date)}</span><span data-testid="status">{cs.status}</span></p>
      <p className={`due ${l.endsWith("h left") ? "urgent" : ""}`}><Icon name="clock" /> {d.note} {d.label}, {l} <code>{d.rule_id}</code></p>
      <nav className="tabs" aria-label={tr(lang, "caseMenu")}>{tabs.map(([k, h]) => <Link key={k} href={h} aria-current={path === h ? "page" : undefined}>{tr(lang, k)}</Link>)}</nav>
    </header>
  );
}
export function Meter({ readiness, risk, band, threshold }: { readiness: number; risk: number; band: string; threshold: number }) {
  return (
    <div className="meter" role="group" aria-label="Readiness and risk">
      <p><span>Readiness</span> <strong data-testid="readiness">{readiness}</strong><span> of 100</span></p>
      <div className="track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readiness} aria-label="Readiness"><i style={{ transform: `scaleX(${readiness / 100})` }} /><b style={{ left: `${threshold}%` }} title={`Threshold ${threshold}`} /></div>
      <p><span>Denial risk</span> <strong data-testid="risk">{risk}</strong> <span>{band}. Risk points, not a probability.</span></p>
    </div>
  );
}
export function Letter({ draft, path, check, title }: { draft: Draft; path: string | null; check: CheckResult | null; title: string }) {
  return (
    <article className="letter" data-testid="letter" aria-label={title}>
      <h2>{title}</h2>
      <p className="letter-meta">Path: {path ?? "none"} {check && <Tag s={check.passed ? "pass" : "fail"} label={check.passed ? "Checker passed" : "Checker failed: manual review"} />}</p>
      <ol>{draft.sentences.map((s, i) => <li key={i} data-clinical={s.source_id.startsWith("DOC-")}><p>{s.text} <Chip>{s.source_id}</Chip></p><small>{s.reason}</small></li>)}</ol>
      {!!draft.missing.length && <p className="gap-text"><Icon name="gap" /> Still missing: {draft.missing.join("; ")}</p>}
      {check && !check.passed && <ul>{check.errors.map((e, i) => <li key={i}><code>{e.code}</code> {e.item}</li>)}</ul>}
    </article>
  );
}
export function useReady() { return useStore().ready; }
