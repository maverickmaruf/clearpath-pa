import { test, type TestInfo } from "@playwright/test";

/** Local runs give each test its own visitor address, so the 10-per-minute limit does not mix tests. Vercel ignores this header. */
export function visitor() {
  if (process.env.BASE_URL) return;
  test.use({ extraHTTPHeaders: { "x-forwarded-for": `test-${Math.random().toString(36).slice(2)}` } });
}
export function note(info: TestInfo, url: string, expected: string, actual: string) {
  info.annotations.push({ type: "url", description: url }, { type: "expected", description: expected }, { type: "actual", description: actual });
}
