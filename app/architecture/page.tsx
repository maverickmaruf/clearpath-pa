import { Card, Page, Table } from "@/components/ui";
export const metadata = { title: "Architecture" };
const Box = ({ x, y, w = 190, t, s }: { x: number; y: number; w?: number; t: string; s: string }) => <g><rect x={x} y={y} width={w} height={64} rx={3} /><text x={x + w / 2} y={y + 27} textAnchor="middle" fontWeight={600}>{t}</text><text className="s" x={x + w / 2} y={y + 47} textAnchor="middle">{s}</text></g>;
export default function Architecture() {
  return (
    <Page title="Architecture" lead="Agents find and write. Code checks. People approve.">
      <Card title="System and agent flow">
        <div className="table" tabIndex={0} role="region" aria-label="System diagram, scrolls sideways on small screens">
          <svg className="diagram" viewBox="0 0 980 400" role="img" aria-label="A coordinator works in the browser. The browser calls the Evidence Agent and the Packet Agent on the server. The Checker tests their output before a person approves it.">
            <defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8" /></marker></defs>
            <Box x={10} y={30} t="Browser" s="Case state, audit trail" />
            <Box x={270} y={30} t="API routes" s="Schema, limits, filters" />
            <Box x={530} y={30} t="Evidence Agent" s="Finds exact quotes" />
            <Box x={780} y={30} t="Live model" s="Only with an API key" />
            <Box x={530} y={165} t="Rule engine" s="Decides and scores" />
            <Box x={780} y={165} t="Offline extractor" s="Phrases and dates" />
            <Box x={530} y={300} t="Packet Agent" s="Drafts, cannot submit" />
            <Box x={270} y={300} t="Checker" s="Quotes, rules, schema" />
            <Box x={10} y={300} t="Human approval" s="Coordinator or physician" />
            <Box x={270} y={165} t="Data files" s="Rules, cases, documents" />
            <g markerEnd="url(#a)">
              <path d="M200 62H268" markerEnd="url(#a)" /><path d="M460 62H528" markerEnd="url(#a)" /><path d="M720 62H778" markerEnd="url(#a)" />
              <path d="M625 94V163" markerEnd="url(#a)" /><path d="M625 229V298" markerEnd="url(#a)" /><path d="M530 332H462" markerEnd="url(#a)" /><path d="M270 332H202" markerEnd="url(#a)" /><path d="M105 300V96" markerEnd="url(#a)" />
              <path d="M460 197H528" markerEnd="url(#a)" /><path className="dash" d="M875 94V163" markerEnd="url(#a)" /><path className="dash" d="M780 197H722" markerEnd="url(#a)" />
            </g>
            <text className="s" x={885} y={134}>If it fails</text>
          </svg>
        </div>
        <p className="hint">Dashed lines show the fallback path.</p>
      </Card>
      <Card title="Agents"><Table label="Agents" head={["Agent", "Job", "Tools", "Limits"]} rows={[
        ["Evidence Agent", "Finds sentences for or against each criterion", "read_rules, read_case_documents", "1 call and 1 repair, 15 seconds, 1,200 tokens"],
        ["Packet Agent", "Drafts from checked findings only", "read_accepted_findings, save_draft", "1 call and 1 repair, 20 seconds, 450 words"],
        ["Checker (code)", "Tests schema, quotes, rules and scores", "Read-only validators", "1 pass, and 1 more after a repair"],
      ]} /><p>The server reads the rules and documents first, then gives them to the model. The model itself gets no tools, so a hidden instruction has nothing to call.</p></Card>
      <Card title="When something fails"><ol className="steps"><li>The live model answers, and the Checker tests it.</li><li>If the Checker finds errors, the model gets one repair.</li><li>If that fails or time runs out, the offline extractor runs.</li><li>If that output fails, the case opens a manual checklist.</li></ol><p>The case screen always shows which path ran.</p></Card>
      <Card title="Storage choice"><p>Case changes stay in browser storage, so the public demo keeps no visitor data on a server. The API routes hold no state. A production version would need a database with separate tenants, which is not built.</p></Card>
      <Card title="Why exact filters"><p>The app selects rules by service code, plan type and effective date, then takes documents from the same case only. This stops a wrong payer rule from reaching a packet.</p></Card>
    </Page>
  );
}
