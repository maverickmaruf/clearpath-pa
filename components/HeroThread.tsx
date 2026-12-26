"use client";
import { useMemo } from "react";
import { assess, docsFor, extract, getCase, rulesFor } from "@/lib/engine";
import { Thread } from "./Thread";

/** The PA-1001 Evidence Thread, computed by the same rule engine as the app. */
export function HeroThread() {
  const { lines, docs, readiness } = useMemo(() => {
    const rules = rulesFor(getCase("PA-1001")!), docs = docsFor("PA-1001");
    const a = assess(rules, extract(rules, docs));
    return { lines: a.lines, docs, readiness: a.readiness };
  }, []);
  return (
    <section aria-label="Try the Evidence Thread">
      <p className="hint">Synthetic case PA-1001, lumbar spine MRI. Readiness <b className="num">{readiness}</b> of 100: one criterion has no proof yet. Select a criterion to follow it.</p>
      <Thread lines={lines} docs={docs} label="What the payer asks for" />
    </section>
  );
}
