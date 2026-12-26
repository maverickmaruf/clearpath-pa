import { AiChecks, Trail } from "@/components/AuditView";
import { Card, Page, Table, Tag } from "@/components/ui";
import { runBias } from "@/lib/golden";
import { RESULTS } from "@/lib/results";
export const metadata = { title: "Audit" };
const when = (t: string) => `${t.slice(0, 16).replace("T", " ")} UTC`;
export default async function Audit() {
  const bias = await runBias(), of = (s: string) => RESULTS.checks.filter((c) => c.source === s);
  const show = (s: "local" | "live") => { const l = of(s); return l.length ? <><p><b>{l.filter((c) => c.status === "pass").length} of {l.length} passed.</b></p><details><summary>Show every check</summary><Table label={`${s} checks`} head={["Time", "URL", "Viewport", "Check", "Expected", "Actual", "Status"]} rows={l.map((c) => [when(c.time), <code key="u">{c.url}</code>, c.viewport, c.name, c.expected, c.actual, <Tag key="t" s={c.status} />])} /></details></> : <p>No results are recorded for this version.</p>; };
  return (
    <Page title="Audit" lead="What the app did, how its AI scored, and which tests ran.">
      <AiChecks builtBias={bias} />
      <Trail />
      <Card title="Build test results">
        {RESULTS.commands.length ? <Table label="Build results" head={["Check", "Command", "Result", "Detail", "Time"]} rows={RESULTS.commands.map((c) => [c.name, <code key="c">{c.command}</code>, <Tag key="t" s={c.status} />, c.detail, when(c.time)])} /> : <p>No results are recorded for this version.</p>}
        <h3>Browser tests on the local production build</h3>{show("local")}
        <p><a href="/test-results.json">Raw results file</a></p>
      </Card>
      <Card title="Live-link checks">
        <p>A clean, logged-out browser session opened the public site. The 390 by 844 results are Phone emulation.</p>{show("live")}
        <p><Tag s="none" label="Pending" /> Physical phone check. No physical phone was available.</p>
      </Card>
    </Page>
  );
}
