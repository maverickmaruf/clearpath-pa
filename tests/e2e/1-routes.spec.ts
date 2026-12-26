import { expect, test } from "@playwright/test";
import { note, visitor } from "./helpers";

const ROUTES = ["/app", "/features", "/demo-user", "/demo-admin", "/admin", "/data", "/security", "/architecture", "/presentation", "/pitchdeck", "/audit"];
visitor();
for (const path of ["/", ...ROUTES]) {
  test(`route ${path}`, async ({ page, baseURL }, info) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res!.status()).toBe(200);
    if (path === "/demo-user") await page.waitForURL("**/app/case/PA-1001");
    if (path === "/demo-admin") await page.waitForURL("**/admin");
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("header select")).toBeEnabled();
    expect(new URL(page.url()).host).toBe(new URL(baseURL!).host);
    expect(await page.locator("input[type=password]").count()).toBe(0);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide, "sideways scroll").toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
    note(info, path, "HTTP 200, no login, no console errors, no sideways scroll", `HTTP ${res!.status()}, no login, ${errors.length} console errors`);
  });
}
