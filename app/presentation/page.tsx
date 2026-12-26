import { Deck } from "@/components/Deck";
import { Button, P } from "@/components/ui";
import { RESULTS } from "@/lib/results";
export const metadata = { title: "Presentation" };
export default function Presentation() {
  const live = RESULTS.checks.filter((c) => c.source === "live"), rows = live.length ? live : RESULTS.checks;
  return <Deck title="Presentation" slides={[
    { t: "Know what is missing before the payer does", b: <p>ClearPath PA is a prior authorization copilot for US orthopedic and spine clinics. Every case in it is Synthetic.</p> },
    { t: "Requests take 13 hours a week", b: <><p>The <a href="https://www.ama-assn.org/practice-management/prior-authorization/fixing-prior-auth-nearly-40-prior-authorizations-week-way">AMA 2024 survey</a> reports 39 requests per physician each week.</p><p><a href="https://www.kff.org/medicare/nearly-50-million-prior-authorization-requests-were-sent-to-medicare-advantage-insurers-in-2023/">KFF</a> reports that 11.7% of Medicare Advantage denials were appealed in 2023, and that over 8 in 10 of those appeals overturned the denial.</p></> },
    { t: "Coordinators search notes by hand", b: <p>The proof is often in the chart, but in free text with varied wording. A missing date can cause a denial.</p> },
    { t: "AI quotes, rules decide, people approve", b: <ul className="steps"><li>AI finds the exact sentence for each criterion.</li><li>Fixed rules decide whether it meets the policy.</li><li>A coordinator or physician approves every submission.</li></ul> },
    { t: "Demo: repair one gap", b: <><p>PA-1001 starts at readiness 70, because the therapy dates are missing. Attach the Synthetic therapy note and it reaches 100.</p><div><Button full href="/app/case/PA-1001?reset=1">Open PA-1001</Button></div></> },
    { t: "It is built to fail safely", b: <ul className="steps"><li>The Checker rejects invented quotes.</li><li>Hidden instructions in a note are set aside.</li><li>Expedited requests and appeals always need a physician.</li><li>If the model fails, the offline extractor takes over.</li></ul> },
    { t: "Results you can check", b: <>{rows.length ? <p className="big">{rows.filter((c) => c.status === "pass").length} of {rows.length}</p> : <p>No results are recorded for this version.</p>}{!!rows.length && <p>browser checks passed on the {live.length ? "live site" : "local production build"}.</p>}<p>Pilot target: <P>24 to 10 minutes per packet</P></p><div><Button href="/audit">Open the evidence</Button></div></> },
    { t: "What comes next", b: <><p>Next is a pilot in Houston. Before we use real health information, we need single sign-on, multi-factor authentication, tenant isolation and a business associate agreement. None of these are built yet.</p><div><Button href="/pitchdeck">Open the pitch deck</Button></div></> },
  ]} />;
}
