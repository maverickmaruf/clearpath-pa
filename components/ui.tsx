import Link from "next/link";
import type { ReactNode } from "react";

const PATHS: Record<string, string> = {
  check: "M3 8.5 6.5 12 13 4.5", gap: "M8 3v6M8 12.2v.3M2 14 8 2l6 12z", conflict: "M3 5h9l-2-2M13 11H4l2 2", stop: "M5 2h6l3 3v6l-3 3H5l-3-3V5zM5 8h6", clock: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 5v3.2l2.2 1.4", shield: "M8 2l5 2v4c0 3-2 5-5 6-3-1-5-3-5-6V4z", doc: "M4 2h5l3 3v9H4zM9 2v3h3", waive: "M3 13V3h8l-2 3 2 3H3",
};
export function Icon({ name }: { name: keyof typeof PATHS | string }) {
  return <svg className="icon" viewBox="0 0 16 16" aria-hidden="true"><path d={PATHS[name] ?? PATHS.doc} /></svg>;
}
type BtnProps = { children: ReactNode; href?: string; full?: boolean; kind?: "primary" | "quiet"; onClick?: () => void; disabled?: boolean; type?: "button" | "submit"; title?: string; describedBy?: string; lang?: string };
/** The only button in the app. `full` forces a full page load, used by reset links. */
export function Button({ children, href, full, kind = "quiet", describedBy, ...rest }: BtnProps) {
  const cls = `btn ${kind}`;
  if (href && !rest.disabled) return full ? <a className={cls} href={href}>{children}</a> : <Link className={cls} href={href} onClick={rest.onClick}>{children}</Link>;
  return <button type="button" className={cls} aria-describedby={describedBy} {...rest}>{children}</button>;
}
/** The only container in the app: a fine top rule and a heading. */
export function Card({ title, children, tone, id, aside, level = 2 }: { title?: ReactNode; children: ReactNode; tone?: "gap" | "paper"; id?: string; aside?: ReactNode; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return <section className={`card ${tone ?? ""}`} id={id}>{title && <header><H>{title}</H>{aside}</header>}{children}</section>;
}
const STATUS: Record<string, [string, string, boolean]> = {
  met: ["check", "Met", false], waived: ["waive", "Waived", false], unmet: ["gap", "Gap", true], conflict: ["conflict", "Conflict", true],
  pass: ["check", "Passed", false], fail: ["gap", "Failed", true], none: ["clock", "Not run", false], Live: ["check", "Live", false], "Not built": ["stop", "Not built", true],
};
export function Tag({ s, label }: { s: string; label?: string }) {
  const [icon, text, gap] = STATUS[s] ?? ["doc", s, false];
  return <span className={`tag ${gap ? "gap" : ""}`}><Icon name={icon} />{label ?? text}</span>;
}
export const Chip = ({ children }: { children: ReactNode }) => <span className="chip">{children}</span>;
export const Notice = ({ icon = "doc", gap, children, id }: { icon?: string; gap?: boolean; children: ReactNode; id?: string }) => <div id={id} className={`notice ${gap ? "gap" : ""}`} role="status"><Icon name={icon} /><div>{children}</div></div>;
export const Skeleton = ({ rows = 5, label }: { rows?: number; label: string }) => <div className="skeleton" role="status" aria-label={label}><p>{label}</p>{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>;
export const Page = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => <div className="page"><header className="page-head"><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}</header>{children}</div>;
export const Table = ({ head, rows, label }: { head: ReactNode[]; rows: ReactNode[][]; label: string }) => (
  <div className="table" tabIndex={0} role="region" aria-label={label}><table><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
);
/** Prints "Projection" beside a business figure. */
export const P = ({ children }: { children: ReactNode }) => <span className="proj">{children} <small>Projection</small></span>;
