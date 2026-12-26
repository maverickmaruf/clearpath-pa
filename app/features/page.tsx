import features from "@/data/features.json";
import { RESULTS } from "@/lib/results";
import { Button, Page, Tag } from "@/components/ui";
export const metadata = { title: "Features" };
export default function Features() {
  return (
    <Page title="Ten claims you can test" lead="Each link resets its case first, so you can test the claims in any order.">
      <ol className="plain">
        {features.map((f) => {
          const r = RESULTS.claims[f.id];
          return (
            <li key={f.id} id={f.id} style={{ padding: "18px 0" }}>
              <h2>{f.id}. {f.name}</h2>
              <p><b>Where:</b> <code>{f.where}</code></p><p><b>Do:</b> {f.do}</p><p><b>See:</b> {f.see}</p>
              <div className="actions">
                <Button full href={`${f.where}?reset=1`}>Open and try</Button>
                <Tag s={f.status} />
                <Tag s={r?.status ?? "none"} label={r ? `Last test ${r.status === "pass" ? "passed" : "failed"}, ${r.source}, ${r.time.slice(0, 16).replace("T", " ")} UTC` : "No test result yet"} />
              </div>
            </li>
          );
        })}
      </ol>
      <h2>Not built</h2>
      <p>Clinic single sign-on, multi-factor authentication, server-side tenant isolation, a business associate agreement, live payer connections and a live health record link. See <a href="/security">Security</a>.</p>
    </Page>
  );
}
