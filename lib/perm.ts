import type { Role } from "./types";
export type Action = "read_case" | "attach_sample" | "draft" | "submit_standard" | "message_payer" | "confirm_clinical" | "approve_expedited" | "approve_appeal" | "change_settings" | "view_logs" | "reset_demo";
const GRANTS: Record<Role, Action[]> = {
  coordinator: ["read_case", "attach_sample", "draft", "submit_standard", "message_payer", "reset_demo"],
  physician: ["read_case", "confirm_clinical", "approve_expedited", "approve_appeal", "reset_demo"],
  admin: ["read_case", "change_settings", "view_logs", "reset_demo"],
};
/** The single permission function. Everything else is denied. */
export const can = (role: Role, action: Action): boolean => GRANTS[role]?.includes(action) ?? false;
export const ROLE_NAMES: Record<Role, string> = { coordinator: "Coordinator", physician: "Physician", admin: "Operations manager" };
export const ACTION_NAMES: Record<Action, string> = {
  read_case: "Read cases", attach_sample: "Attach samples", draft: "Draft packets and appeals", submit_standard: "Submit standard requests", message_payer: "Write to the payer thread",
  confirm_clinical: "Confirm clinical findings", approve_expedited: "Approve expedited requests", approve_appeal: "Approve appeals", change_settings: "Change settings and rules", view_logs: "View all logs", reset_demo: "Reset the demo",
};
/** Which action approves this submission. Physician review can be required for standard requests, never removed for the others. */
export function approvalAction(kind: "standard" | "expedited" | "appeal", physicianReview: boolean): Action {
  if (kind === "appeal") return "approve_appeal";
  return kind === "expedited" || physicianReview ? "approve_expedited" : "submit_standard";
}