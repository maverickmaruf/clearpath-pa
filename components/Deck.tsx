"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "./ui";
export function Deck({ title, slides }: { title: string; slides: { t: string; b: ReactNode }[] }) {
  const [i, setI] = useState(0), n = slides.length, go = (x: number) => setI(Math.min(n - 1, Math.max(0, x)));
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1, Home: -n, End: n }[e.key];
      if (d) { e.preventDefault(); setI((x) => Math.min(n - 1, Math.max(0, x + d))); }
    };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, [n]);
  return (
    <div className="page"><h1>{title}</h1>
      <div className="actions"><Button onClick={() => go(i - 1)} disabled={i === 0}>Previous</Button><Button kind="primary" onClick={() => go(i + 1)} disabled={i === n - 1}>Next</Button><span className="num" data-testid="slide-no" role="status">Slide {i + 1} of {n}</span><span className="hint">Or use the arrow keys.</span></div>
      <article className="slide" aria-label={`Slide ${i + 1}`}><h2>{slides[i].t}</h2>{slides[i].b}</article>
    </div>
  );
}
