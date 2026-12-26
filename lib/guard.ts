export const MAX_TEXT = 4000;
const PII = [
  /\b\d{3}-\d{2}-\d{4}\b/, // Social Security
  /[\w.+-]+@[\w-]+\.[\w.]+/, // email
  /(?:\+?1[-. ]?)?\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/, // phone
  /\b(?:member|subscriber|policy|MRN)\s*(?:id|no|number|#)?\s*[:#]?\s*[A-Z]{0,4}\d{5,}\b/i, // member number
  /\b[A-Z]{2,4}\d{7,}\b/, /\b\d{9,}\b/,
];
export function guardText(t: string): string | null {
  if (t.length > MAX_TEXT) return "Text is over 4,000 characters";
  return PII.some((p) => p.test(t)) ? "Synthetic data only" : null;
}