import { HeroThread } from "@/components/HeroThread";
import { LaunchPlan } from "@/components/LaunchPlan";
import { Button, Card, P } from "@/components/ui";

const AMA = "https://www.ama-assn.org/practice-management/prior-authorization/fixing-prior-auth-nearly-40-prior-authorizations-week-way";
const KFF = "https://www.kff.org/medicare/nearly-50-million-prior-authorization-requests-were-sent-to-medicare-advantage-insurers-in-2023/";
const Src = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export default function Home() {
  return (
    <div className="page">
      <section className="hero">
        <h1>Know what is missing before the payer does.</h1>
        <p className="lead">ClearPath PA checks a chart against payer criteria, shows the sentence that proves each one, and helps your team fix gaps before the deadline.</p>
        <div className="actions"><Button kind="primary" href="/demo-user">Try the demo</Button><span className="hint">Synthetic cases only. No login.</span></div>
      </section>
      <HeroThread />

      <Card title="The problem">
        <div className="figures">
          <p><b>39</b> requests per physician each week. <Src href={AMA}>AMA 2024 survey</Src></p>
          <p><b>13 hours</b> of physician and staff time each week. <Src href={AMA}>AMA 2024 survey</Src></p>
          <p><b>6.4%</b> of Medicare Advantage requests denied in 2023. <Src href={KFF}>KFF analysis</Src></p>
          <p><b>11.7%</b> of those denials appealed. <Src href={KFF}>KFF analysis</Src></p>
          <p><b>Over 8 in 10</b> of those appeals overturned the denial. <Src href={KFF}>KFF analysis</Src></p>
        </div>
        <p>Many denials are never challenged, yet most appeals succeed. A complete first packet avoids the delay.</p>
      </Card>

      <Card title="How a case moves">
        <ol className="steps">
          <li><b>Rank.</b> The queue sorts every case by its legal deadline.</li>
          <li><b>Check.</b> Coverage and code problems stop work early.</li>
          <li><b>Prove.</b> Each criterion links to one exact sentence in the chart.</li>
          <li><b>Rehearse.</b> The app argues as the payer and names the weakest point.</li>
          <li><b>Draft.</b> The letter cites a document for every clinical line.</li>
          <li><b>Approve.</b> A person approves. The app cannot submit by itself.</li>
        </ol>
        <p>AI finds and quotes the evidence. Fixed rules decide whether a criterion is met.</p>
        <p>Pilot target: <P>24 to 10 minutes per packet</P></p>
      </Card>

      <Card title="Pricing">
        <ul className="plain">
          <li>Clinic site: <P>US$6,000 per year</P>, billed at <P>US$500 per month</P></li>
          <li>Health system or revenue-cycle company: <P>US$90,000 per year</P></li>
          <li>High-volume partner: <P>US$2 per packet</P></li>
        </ul>
        <p className="hint">There are no customers or revenue yet.</p>
      </Card>

      <LaunchPlan />

      <Card title="Check our work">
        <div className="actions"><Button href="/features">Features and test results</Button><Button href="/security">Security</Button><Button href="/data">Data</Button><Button href="/audit">Audit</Button></div>
      </Card>
    </div>
  );
}
