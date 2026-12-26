import raw from "@/public/test-results.json";
export interface Check { source: "local" | "live"; time: string; url: string; viewport: string; name: string; expected: string; actual: string; status: "pass" | "fail" }
export interface Results { generated_at: string | null; commands: { name: string; command: string; status: "pass" | "fail"; detail: string; time: string }[]; claims: Record<string, { status: "pass" | "fail"; source: string; time: string }>; checks: Check[] }
export const RESULTS = raw as unknown as Results;
