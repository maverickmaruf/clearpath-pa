"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { fmtMoment, NOW_MS } from "@/lib/time";
import { tr, type Key } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { useStore } from "./Store";
import { Button } from "./ui";

const NAV: [Key, string, RegExp][] = [
  ["work", "/app", /^\/(app|demo-user)/], ["features", "/features", /^\/features/], ["admin", "/admin", /^\/(admin|demo-admin)/],
  ["trust", "/security", /^\/(security|data|audit)/], ["about", "/architecture", /^\/(architecture|presentation|pitchdeck)/],
];
const SUB: Record<string, [string, string][]> = {
  trust: [["Security", "/security"], ["Data", "/data"], ["Audit", "/audit"]],
  about: [["Architecture", "/architecture"], ["Presentation", "/presentation"], ["Pitch deck", "/pitchdeck"]],
};
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), { state, update, mode, ready } = useStore();
  const lang = state?.lang ?? "en", t = (k: Key) => tr(lang, k);
  const here = NAV.find(([, , re]) => re.test(path))?.[0];
  return (
    <>
      <a className="skip" href="#main">{t("skip")}</a>
      <header className="shell">
        <div className="bar">
          <Link href="/" className="brand">ClearPath PA</Link>
          <nav aria-label={t("menu")}>{NAV.map(([k, href]) => <Link key={k} href={href} aria-current={here === k ? "page" : undefined}>{t(k)}</Link>)}</nav>
          <button type="button" className="lang" disabled={!ready} lang={lang === "en" ? "es" : "en"} onClick={() => update((s) => ({ ...s, lang: s.lang === "en" ? "es" : "en" }))}>{lang === "en" ? "Español" : "English"}</button>
        </div>
        <div className="meta">
          <span>{t("clock")}: <b>{fmtMoment(NOW_MS)}</b></span>
          <span className="mode" data-testid="mode">{mode}</span>
          <label>{t("role")} <select value={state?.role ?? "coordinator"} disabled={!ready} onChange={(e) => update((s) => ({ ...s, role: e.target.value as Role }))}>
            <option value="coordinator">{t("coordinator")}</option><option value="physician">{t("physician")}</option><option value="admin">{t("manager")}</option>
          </select></label>
        </div>
        {here && SUB[here] && <nav className="sub" aria-label={t(here)}>{SUB[here].map(([n, h]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined}>{n}</Link>)}</nav>}
      </header>
      <main id="main">{path.startsWith("/app") && <Tour />}{children}</main>
      <footer className="foot"><p>{t("footer")}</p><p>CPT is a registered trademark of the American Medical Association. Service descriptions here are our own.</p></footer>
    </>
  );
}
const STEPS = ["Pick the nearest deadline.", "Follow the evidence.", "Approve the packet."];
function Tour() {
  const { state, update } = useStore(), [i, setI] = useState(0);
  if (!state?.tour) return null;
  const end = () => update((s) => ({ ...s, tour: false }));
  return <aside className="tour" aria-label="Quick tour"><p><b>{i + 1} of 3.</b> {STEPS[i]}</p><div>{i < 2 && <Button onClick={() => setI(i + 1)}>Next tip</Button>}<Button onClick={end}>{i < 2 ? "Skip tour" : "Got it"}</Button></div></aside>;
}
