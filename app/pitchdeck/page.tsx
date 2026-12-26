import { Deck } from "@/components/Deck";
import { LaunchPlan } from "@/components/LaunchPlan";
import { P, Table } from "@/components/ui";
export const metadata = { title: "Pitch deck" };
const YEARS = [
  ["Year 1", "100", "2", "50,000", "US$0.60M + US$0.18M + US$0.10M", "US$0.88M"],
  ["Year 2", "600", "15", "500,000", "US$3.60M + US$1.35M + US$1.00M", "US$5.95M"],
  ["Year 3", "2,000", "70", "2,000,000", "US$12.00M + US$6.30M + US$4.00M", "US$22.30M"],
  ["Year 4", "4,800", "200", "4,500,000", "US$28.80M + US$18.00M + US$9.00M", "US$55.80M"],
  ["Year 5", "8,000", "400", "8,000,000", "US$48M + US$36M + US$16M", "US$100M"],
];
export default function Pitch() {
  return <Deck title="Pitch deck" slides={[
    { t: "ClearPath PA", b: <><p>We help specialty clinics send complete prior authorization requests before the deadline.</p><p><b>We have no customers or revenue yet.</b> Every business figure in this deck is a Projection.</p></> },
    { t: "Clinics lose time on avoidable gaps", b: <><p>The <a href="https://www.ama-assn.org/practice-management/prior-authorization/fixing-prior-auth-nearly-40-prior-authorizations-week-way">AMA 2024 survey</a> reports 39 requests and 13 hours per physician each week.</p><p>Our first users are coordinators at orthopedic and spine practices with 5 to 30 physicians.</p></> },
    { t: "One site saves more than it pays", b: <><p>Time saved: <P>100 packets x 14 minutes = 1,400 minutes</P></p><p>That is <P>23.3 hours per month</P></p><p>At <P>US$25 per hour</P>, it is worth about <P>US$583 per month</P></p><p>The price is <P>US$500 per month</P></p></> },
    { t: "Three ways to pay", b: <ul className="plain"><li>Clinic sites subscribe: <P>US$6,000 per year</P></li><li>Health systems and revenue-cycle companies sign yearly contracts: <P>US$90,000 per year</P></li><li>High-volume partners pay by use: <P>US$2 per packet</P></li></ul> },
    { t: "Revenue over five years", b: <Table label="Revenue Projection" head={["Year", "Sites", "Enterprises", "Partner packets", "Sites + enterprises + packets", "Total"]} rows={YEARS.map((r) => r.map((c, i) => (i ? <P key={i}>{c}</P> : c)))} /> },
    { t: "How Year 5 reaches the total", b: <><p><P>8,000 sites x US$6,000 = US$48M</P></p><p><P>400 enterprises x US$90,000 = US$36M</P></p><p><P>8M packets x US$2 = US$16M</P></p><p className="big"><P>US$100M</P></p></> },
    { t: "Each site is profitable", b: <><p>Packet cost: <P>US$0.40</P></p><p>It is made of <P>US$0.06 AI</P>, <P>US$0.04 hosting</P> and <P>US$0.30 support</P></p><p>Site cost: <P>US$480 + US$720 = US$1,200</P> at <P>1,200 packets a year</P></p><p>Gross margin: <P>US$4,800 / US$6,000 = 80%</P></p><p>Payback: <P>US$3,000 / US$400 = 7.5 months</P></p></> },
    { t: "How we find the first 100 sites", b: <LaunchPlan /> },
    { t: "Houston first, then further", b: <ol className="steps"><li><b>Houston.</b> Orthopedic and spine clinics, English and Spanish, US dollars, Texas rules, US data location.</li><li><b>Texas, then national.</b> Versioned state rules, payer adapters for X12 278 and FHIR, separate tenants and a second US region.</li><li><b>Dubai, then Riyadh.</b> Arabic right-to-left screens, AED and SAR billing, local payer rules and legal review, health data hosted in each country, and Saudi NPHIES integration.</li></ol> },
    { t: "What must be true", b: <><p>Site churn is <P>10% per year</P></p><p>Enterprise pilots last <P>90 days</P></p><p>Partner sales start in <P>Year 2</P></p><p>Customer counts are net of churn. Next, we need 10 design partners to test the time saving.</p></> },
  ]} />;
}
