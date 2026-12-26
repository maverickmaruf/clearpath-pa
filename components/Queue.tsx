"use client";
import Link from "next/link";
import { useState } from "react";
import { CASES, deadline, PLANS, SERVICES } from "@/lib/engine";
import { left, NOW_MS } from "@/lib/time";
import { assessCase, useStore } from "./Store";
import { Icon, Skeleton } from "./ui";

const DAY = 86400000, START = Date.parse("2027-01-04T00:00:00-06:00");
const DAYS = ["Mon 4", "Tue 5", "Wed 6", "Thu 7", "Fri 8", "Sat 9", "Sun 10"];
const pos = (at: number) => Math.min(100, Math.max(0, ((at - START) / (7 * DAY)) * 100));

export function Queue() {
  const { state, ready } = useStore(), [q, setQ] = useState("");
  const list = CASES.map((c) => ({ c, d: deadline(c) })).sort((a, b) => a.d.at - b.d.at)
    .filter(({ c }) => `${c.case_id} ${c.patient_alias} ${SERVICES[c.service_code]} ${PLANS[c.plan_type]} ${state?.cases[c.case_id]?.status ?? c.status}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="page">
      <header className="page-head"><h1>Nearest deadline first</h1><p className="lead">12 Synthetic cases on a 7-day ribbon, ranked by legal deadline.</p></header>
      <label className="search">Find a case <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PA-1003, knee, Medicare" /></label>
      {!ready ? <Skeleton rows={12} label="Loading cases" /> : !list.length ? <p className="empty">No cases match</p> : (
        <div className="queue" data-testid="queue">
          <div className="axis" aria-hidden="true"><span /><div>{DAYS.map((d) => <span key={d}>{d}</span>)}</div><span /></div>
          <ol>{list.map(({ c, d }) => {
            const cs = state!.cases[c.case_id], a = assessCase(c.case_id, cs, state!.settings), l = left(d.at), urgent = l.endsWith("h left"), later = d.at > START + 7 * DAY;
            return <li key={c.case_id}><Link href={`/app/case/${c.case_id}`}>
              <span className="who"><b>{c.case_id}</b> {SERVICES[c.service_code]}<small>Synthetic, {c.patient_alias}, {PLANS[c.plan_type]}</small></span>
              <span className="ribbon" role="img" aria-label={`Due ${d.label}`}><i className="now" style={{ left: `${pos(NOW_MS)}%` }} /><i className={`dot ${urgent ? "urgent" : ""} ${later ? "later" : ""}`} style={{ left: `${pos(d.at)}%` }} /></span>
              <span className="when"><b className={urgent ? "urgent" : ""}><Icon name="clock" />{l}</b><small><code>{d.rule_id}</code> {d.label}</small></span>
              <span className="state">{cs?.status ?? c.status}<small>{a.scored ? <>Readiness <b className="num">{a.readiness}</b></> : "Manual checklist"}</small></span>
            </Link></li>;
          })}</ol>
        </div>)}
    </div>
  );
}
