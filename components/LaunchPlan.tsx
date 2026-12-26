"use client";
import { useState } from "react";
import { Button, Card, P } from "./ui";

const EMAIL = `Subject: 30-day prior authorization pilot

Hello,

We are building ClearPath PA for orthopedic and spine practices. It shows which payer criteria a chart proves and what is missing before you submit.

We would like to run a 30-day pilot with your team. We start with a time study of your current process, then compare the results. The demo uses Synthetic cases only, so no patient data is needed to try it.

Would 20 minutes next week suit you?`;

export function LaunchPlan() {
  const [msg, setMsg] = useState(""), [show, setShow] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setMsg("Pilot email copied."); }
    catch { setShow(true); setMsg("Copy was blocked. Select the text below."); }
  };
  return (
    <Card title="Launch plan">
      <p>We start with Houston practice-manager groups, orthopedic administrator associations, revenue-cycle consultants, and search pages for lumbar MRI checklists.</p>
      <h3>First 100 clinic sites</h3>
      <ul className="plain">
        <li>Months 1 to 3: <P>10 design partners</P> from direct outreach.</li>
        <li>Months 4 to 6: <P>30 sites</P> from referrals and Houston events.</li>
        <li>Months 7 to 12: <P>60 sites</P> from <P>6 billing partners</P> with <P>10 sites each</P></li>
        <li>Total: <P>10 + 30 + 60 = 100</P></li>
      </ul>
      <p>Offer: a <P>30-day pilot</P> with a baseline time study, and a <P>40% paid conversion</P> target.</p>
      <div className="actions"><Button onClick={copy}>Copy pilot email</Button><span role="status">{msg}</span></div>
      {show && <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{EMAIL}</pre>}
      <p className="hint">This page collects no contact details.</p>
    </Card>
  );
}
