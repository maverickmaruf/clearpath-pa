// Builds public/test-results.json from the real reports in reports/. It never invents a result.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, "")) : null);
const commands = [];
for (const [f, name, command] of [["reports/typecheck.json", "Type check", "npm run typecheck"], ["reports/build.json", "Production build", "npm run build"]]) {
  const r = read(f); if (r) commands.push({ name, command, status: r.exit === 0 ? "pass" : "fail", detail: `Exit code ${r.exit}`, time: r.time });
}
const unit = read("reports/unit.json");
if (unit) commands.push({ name: "Unit tests", command: "npm test", status: unit.success ? "pass" : "fail", detail: `${unit.numPassedTests} of ${unit.numTotalTests} passed`, time: new Date(unit.startTime).toISOString() });

const flat = (s) => [...(s.specs ?? []), ...(s.suites ?? []).flatMap(flat)];
const checks = [], claims = {};
for (const [source, file, base] of [["local", "reports/e2e.json", "http://localhost:3100"], ["live", "reports/e2e-live.json", process.env.LIVE_URL ?? ""]]) {
  const r = read(file); if (!r) continue;
  const rows = r.suites.flatMap(flat).flatMap((sp) => sp.tests.map((t) => {
    const x = t.results.at(-1), a = Object.fromEntries([...(t.annotations ?? []), ...(x?.annotations ?? [])].map((n) => [n.type, n.description]));
    const pass = x?.status === "passed";
    return { source, time: x?.startTime ?? r.stats.startTime, url: base + (a.url ?? ""), viewport: t.projectName.startsWith("phone") ? `390 by 844${source === "live" ? ", Phone emulation" : ""}` : "1440 by 900", name: sp.title, expected: a.expected ?? "Test passes", actual: pass ? a.actual ?? "Passed" : `Failed: ${(x?.error?.message ?? x?.status ?? "not run").replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0].slice(0, 160)}`, status: pass ? "pass" : "fail" };
  }));
  checks.push(...rows);
  for (const c of rows) { const id = c.name.match(/^F\d+/)?.[0]; if (!id) continue; const old = claims[id]; claims[id] = { status: c.status === "fail" || (old?.source === source && old.status === "fail") ? "fail" : "pass", source, time: c.time }; }
  const ok = rows.filter((c) => c.status === "pass").length;
  commands.push({ name: source === "live" ? "Browser tests, live site" : "Browser tests, local build", command: source === "live" ? "npm run e2e, with BASE_URL set" : "npm run e2e", status: ok === rows.length ? "pass" : "fail", detail: `${ok} of ${rows.length} passed`, time: r.stats.startTime });
}
writeFileSync("public/test-results.json", JSON.stringify({ generated_at: new Date().toISOString(), commands, claims, checks }, null, 1));
console.log(commands.map((c) => `${c.name}: ${c.status}, ${c.detail}`).join("\n"));
console.log(checks.filter((c) => c.status === "fail").map((c) => `FAIL ${c.source} ${c.viewport} ${c.name}: ${c.actual}`).join("\n"));
