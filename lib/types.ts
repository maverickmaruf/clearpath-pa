export type Role = "coordinator" | "physician" | "admin";
export type Status = "met" | "unmet" | "conflict";
export type Path = "live model" | "live model, one repair" | "offline extractor" | "manual checklist";
export interface Rule { rule_id: string; version: string; kind: string; service_code: string; plan_type: string; criterion: string; weight: number; objection: string; fix: string; source_name: string; source_url: string; effective_date: string; expires: string | null; verified: boolean; note?: string }
export interface Case { case_id: string; label: string; patient_alias: string; plan_type: string; service_code: string; diagnosis_code: string; service_date: string; received_at: string; urgency: string; status: string; seeded?: boolean; denial_notice_date?: string; plan_due_at?: string; approval_rate?: number; requests_reviewed?: number }
export interface Doc { document_id: string; case_id: string; type: string; date: string; author_role: string; text: string; attachable?: boolean }
export interface Eligibility { case_id: string; active_from: string; active_to: string; pa_required: boolean }
export interface Finding { rule_id: string; status: Status; document_id: string; quote: string; reason: string }
export interface Sentence { document_id: string; n: number; text: string }
export interface DraftSentence { text: string; source_id: string; reason: string }
export type DraftType = "packet" | "appeal" | "rehearsal" | "patient_update";
export interface Draft { case_id: string; draft_type: DraftType; sentences: DraftSentence[]; missing: string[] }
export interface CheckResult { passed: boolean; errors: { code: string; item: string }[] }
export interface Correction { status: Status; document_id: string; quote: string; why: string; role: Role }
export interface Message { from: string; text: string; at: string }
export interface CaseState {
  attached: string[]; extraDocs: Doc[]; findings: Finding[] | null; path: Path | null; quarantined: Sentence[];
  eligChecked: boolean; analyzed: boolean; codesChecked: boolean; accepted: string[]; corrections: Record<string, Correction>;
  waiver: boolean; draft: Draft | null; draftPath: Path | null; check: CheckResult | null; status: string;
  approval: { role: Role; at: string; kind: string } | null; messages: Message[];
}
export interface Settings { threshold: number; disabled: string[]; ai: boolean; physicianReview: boolean }
export interface AuditEvent {
  n: number; time: string; case_id: string; action: string; agent: string; mode: string; prompt_version: string; rule_versions: string;
  duration_ms: number; check: string; role: string; old_value: string; new_value: string; prev_hash: string; hash: string;
}