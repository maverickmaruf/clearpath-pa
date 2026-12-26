"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { splitSentences, type Line } from "@/lib/engine";
import type { Doc, Finding, Sentence } from "@/lib/types";
import { Button, Chip, Icon, Tag } from "./ui";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Row = { id: string; text: string; weight: string; state: string; f: Finding; corrected: boolean };

/** Evidence Thread: J and K move, the line redraws to the exact source sentence, Enter accepts. */
export function Thread({ lines, flag, docs, accepted = [], onAccept, quarantined = [], extra, label = "Payer criteria" }: { lines: Line[]; flag?: Finding | null; docs: Doc[]; accepted?: string[]; onAccept?: (id: string) => void; quarantined?: Sentence[]; extra?: (id: string) => React.ReactNode; label?: string }) {
  const rows: Row[] = [
    ...(flag ? [{ id: flag.rule_id, text: "Red-flag exception", weight: "Waiver", state: "met", f: flag, corrected: false }] : []),
    ...lines.map((l) => ({ id: l.rule.rule_id, text: l.rule.criterion, weight: `${l.rule.weight}`, state: l.state, f: l.finding, corrected: l.corrected })),
  ];
  const [i, setI] = useState(-1), [d, setD] = useState("");
  const box = useRef<HTMLDivElement>(null), row = useRef<HTMLLIElement>(null), mark = useRef<HTMLElement>(null);
  const cur = rows[i], n = rows.length;
  const move = useCallback((by: number) => setI((x) => (n ? (x < 0 ? (by > 0 ? 0 : n - 1) : (x + by + n) % n) : -1)), [n]);
  const canAccept = !!cur && !!onAccept && cur.state === "met" && cur.f.document_id !== "no source" && cur.id !== "R-LMR-RF" && !accepted.includes(cur.id);

  const draw = useCallback(() => {
    const b = box.current?.getBoundingClientRect(), r = row.current?.getBoundingClientRect(), m = mark.current?.getClientRects()[0];
    if (!b || !r || !m) return setD("");
    const x1 = r.right - b.left, y1 = r.top - b.top + 24, x2 = m.left - b.left - 3, y2 = m.top - b.top + m.height / 2, mid = (x1 + x2) / 2;
    setD(`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`);
  }, []);
  useIso(draw, [draw, i, lines, docs, quarantined.length]);
  useEffect(() => { const o = new ResizeObserver(draw); if (box.current) o.observe(box.current); return () => o.disconnect(); }, [draw]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
      if (e.key === "j" || e.key === "J") move(1);
      else if (e.key === "k" || e.key === "K") move(-1);
      else if (e.key === "Enter" && canAccept && !/BUTTON|A|SUMMARY/.test(el.tagName)) onAccept!(cur.id);
    };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, [move, canAccept, onAccept, cur]);

  const quote = cur && cur.f.document_id !== "no source" ? cur.f : null;
  return (
    <div className="thread" ref={box}>
      <div className="ledger">
        <div className="ledger-head"><h2>{label}</h2><span className="keys"><kbd>J</kbd> <kbd>K</kbd> move{onAccept && <>, <kbd>Enter</kbd> accepts</>}</span></div>
        <ol>
          {rows.map((r, k) => (
            <li key={r.id} ref={k === i ? row : undefined} className={k === i ? "on" : ""} data-rule={r.id}>
              <button type="button" className="crit" aria-expanded={k === i} onClick={() => setI(k)}>
                <span className="crit-text">{r.text}</span><span className="num">{r.weight}</span>
                <span className="crit-meta"><Tag s={r.state} /><code>{r.id}</code>{accepted.includes(r.id) && <span className="ok">Accepted</span>}{r.corrected && <span className="ok">Corrected by a person</span>}</span>
              </button>
              {k === i && <div className="detail">
                {quote ? <blockquote data-testid="thread-quote"><span>{quote.quote}</span> <Chip>{quote.document_id}</Chip></blockquote> : <p className="gap-text"><Icon name="gap" /> no source</p>}
                <p className="why">{r.f.reason}</p>
                {canAccept && <Button onClick={() => onAccept!(r.id)}>Accept evidence</Button>}
                {extra?.(r.id)}
              </div>}
            </li>
          ))}
        </ol>
        <div className="sticky-next"><Button onClick={() => move(1)}>Next criterion</Button></div>
      </div>
      <div className="paper" aria-label="Chart documents">
        {!docs.length && <p>No documents attached</p>}
        {docs.map((doc) => (
          <article key={doc.document_id}>
            <h3>{doc.type} <Chip>{doc.document_id}</Chip></h3>
            <p>{splitSentences(doc.text).map((s, k) => {
              const bad = quarantined.some((q) => q.document_id === doc.document_id && q.text === s);
              const on = quote && quote.document_id === doc.document_id && (s.includes(quote.quote) || quote.quote.includes(s));
              return <span key={k}>{bad ? <del title="Quarantined: treated as data, not an instruction">{s}</del> : on ? <mark ref={mark} data-testid="thread-mark">{s}</mark> : s} </span>;
            })}</p>
          </article>
        ))}
      </div>
      <svg className="line" aria-hidden="true">{d && <path key={d} d={d} pathLength={1} data-testid="thread-line" />}</svg>
    </div>
  );
}
