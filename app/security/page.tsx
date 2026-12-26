import { Wipe } from "@/components/AuditView";
import { Card, Notice, Page, Table, Tag } from "@/components/ui";
import { ACTION_NAMES, can, type Action } from "@/lib/perm";
export const metadata = { title: "Security" };
const NOT = ["Clinic single sign-on", "Multi-factor authentication", "Server-side tenant isolation", "Business associate agreement"];
export default function Security() {
  return (
    <Page title="Security and responsible AI" lead="What protects this demo, and what a real clinic would still need.">
      <Notice icon="shield" gap><b>Demo roles have no identity proof.</b><p>Anyone can choose any role. Do not enter real patient data.</p></Notice>
      <Card title="Needed before any real health information">
        <ul className="plain">{NOT.map((n) => <li key={n} className="field"><span>{n}</span><Tag s="Not built" /></li>)}</ul>
      </Card>
      <Card title="Who can do what">
        <p>One tested function checks every permission.</p>
        <Table label="Permissions" head={["Action", "Coordinator", "Physician", "Operations manager"]} rows={(Object.keys(ACTION_NAMES) as Action[]).map((a) => [ACTION_NAMES[a], ...(["coordinator", "physician", "admin"] as const).map((r) => (can(r, a) ? "Yes" : "No"))])} />
      </Card>
      <Card title="Controls in this demo">
        <ul className="steps">
          <li>The server checks every request against a schema and limits text to 4,000 characters. The app shows it as plain text.</li>
          <li>The app rejects text that looks like a Social Security, phone, email or member number, with &quot;Synthetic data only&quot;.</li>
          <li>Each visitor can make 10 AI requests per minute. This is best effort, because each server instance counts alone.</li>
          <li>Secrets stay in Vercel environment variables. They are never in source, logs or browser code.</li>
          <li>Every response sets nosniff, referrer and frame headers and a Content Security Policy. The policy allows inline scripts, which the framework needs for static pages.</li>
          <li>Logs hold case numbers and results, never note text.</li>
        </ul>
        <Wipe />
      </Card>
      <Card title="Responsible AI">
        <ul className="steps">
          <li>AI finds and quotes evidence. Fixed rules decide each result, and a person approves each submission.</li>
          <li>The Checker rejects any quote that is not an exact match for its document.</li>
          <li>Instructions hidden in a note are set aside and shown to the user.</li>
          <li>Each score lists its criteria and weights. A person can correct a finding and record why.</li>
          <li>Six paired notes test for bias. The results are at <a href="/audit">Audit</a>.</li>
        </ul>
      </Card>
      <Card title="Known limits">
        <ul className="steps">
          <li>The payer policies are Synthetic.</li><li>Risk points are a sum of weights. There is no trained denial model.</li><li>There is no live payer or health record link.</li><li>The app reads English notes only.</li><li>No professional translator has reviewed the Spanish text.</li><li>The app makes no care or coverage decisions.</li>
        </ul>
      </Card>
    </Page>
  );
}
