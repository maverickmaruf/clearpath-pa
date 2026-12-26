import type { AuditEvent } from "./types";
/** Small synchronous SHA-256 (FIPS 180-4), so audit events are chained in order without async races. */
const K = new Uint32Array(64), H0 = new Uint32Array(8);
(() => {
  let n = 2, i = 0;
  const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) >>> 0;
  while (i < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (i < 8) H0[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); } n++; }
})();
export function sha256(text: string): string {
  const b = new TextEncoder().encode(text), len = ((b.length + 9 + 63) >> 6) << 6, m = new Uint8Array(len);
  m.set(b); m[b.length] = 0x80;
  const v = new DataView(m.buffer); v.setUint32(len - 8, Math.floor((b.length * 8) / 4294967296)); v.setUint32(len - 4, (b.length * 8) >>> 0);
  const h = H0.slice(), w = new Uint32Array(64), r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) w[i] = (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) >>> 0;
    let [a, c1, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c1) ^ (a & c) ^ (c1 & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = c1; c1 = a; a = (t1 + t2) >>> 0;
    }
    [a, c1, c, d, e, f, g, hh].forEach((x, i) => { h[i] = (h[i] + x) >>> 0; });
  }
  return [...h].map((x) => x.toString(16).padStart(8, "0")).join("");
}
const body = (e: Omit<AuditEvent, "hash">) => JSON.stringify([e.n, e.time, e.case_id, e.action, e.agent, e.mode, e.prompt_version, e.rule_versions, e.duration_ms, e.check, e.role, e.old_value, e.new_value, e.prev_hash]);
export function chain(prev: AuditEvent[], e: Omit<AuditEvent, "n" | "prev_hash" | "hash">): AuditEvent[] {
  const full = { ...e, n: prev.length + 1, prev_hash: prev.at(-1)?.hash ?? "0".repeat(64) };
  return [...prev, { ...full, hash: sha256(body(full)) }];
}
export function verifyTrail(list: AuditEvent[]): { ok: boolean; at: number | null } {
  let prev = "0".repeat(64);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.n !== i + 1 || e.prev_hash !== prev || sha256(body(e)) !== e.hash) return { ok: false, at: i + 1 };
    prev = e.hash;
  }
  return { ok: true, at: null };
}