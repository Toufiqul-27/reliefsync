import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import process from "node:process";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
let browser;
try {
  const executablePath =
    process.env.CHROME_PATH ||
    [
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/chromium",
      "/usr/bin/google-chrome",
    ].find(existsSync);
  assert.ok(executablePath, "Set CHROME_PATH to an installed browser.");
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const staffRequests = [];
  const pageErrors = [];
  const consoleErrors = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/staff/")) staffRequests.push(request.url());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  const base = server.resolvedUrls.local[0];
  await page.goto(base, { waitUntil: "networkidle" });
  await page.screenshot({
    path: "frontend-review/screenshots/sprint-overview-desktop.png",
    fullPage: true,
  });
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await mobilePage.goto(base, { waitUntil: "networkidle" });
  await mobilePage.screenshot({
    path: "frontend-review/screenshots/sprint-overview-mobile.png",
    fullPage: true,
  });
  await mobilePage.close();
  const mainHeading = () => page.locator("main h1").first().textContent();
  assert.equal(await mainHeading(), "Operations overview");
  assert.equal(await page.getByRole("link", { name: /Admin|Moderation/ }).count(), 0);

  for (const [hash, heading] of [
    ["dashboard", "Dashboard"],
    ["disaster-map", "Disaster map"],
    ["resources", "Resources"],
    ["village-needs", "Village needs"],
    ["optimization", "Optimization"],
    ["partnerships", "Partnerships"],
    ["simulation", "Simulation"],
    ["reports", "Projected impact"],
  ]) {
    await page.goto(base + "#" + hash, { waitUntil: "networkidle" });
    assert.equal(await mainHeading(), heading, "public route " + hash);
  }

  await page.goto(base + "#disaster-map", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Inspect a resource shortage" }).click();
  await page.getByRole("link", { name: /Optimize .* allocation/ }).click();
  assert.equal(await mainHeading(), "Optimization");
  await page.goto(base + "#preview/admin/users", { waitUntil: "networkidle" });
  assert.equal(await mainHeading(), "Operations overview");
  await page.goto(base + "#moderator/verifications", { waitUntil: "networkidle" });
  assert.equal(await mainHeading(), "Operations overview");
  assert.equal(await page.getByRole("link", { name: /Admin|Moderation/ }).count(), 0);

  await page.goto(base + "#resources", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Add resource" }).click();
  await page.getByLabel("Organization").selectOption({ index: 1 });
  await page
    .locator("form label")
    .filter({ hasText: "Resource" })
    .locator("select")
    .selectOption({ label: "Medicine" });
  await page.getByLabel(/^Quantity/).fill("1");
  await page.getByRole("button", { name: "Save record" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Added medicine record" })
    .waitFor();

  await page.goto(base + "#partnerships", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Request partnership" }).first().click();
  await page.getByRole("button", { name: "Accept locally" }).first().waitFor();

  await page.goto(base + "#simulation", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Simulation Mode" }).click();
  await page
    .getByLabel("Scenario action")
    .selectOption({ label: "Increase village demand" });
  const baseline = await page
    .getByRole("row")
    .filter({ hasText: "Food" })
    .last()
    .innerText();
  await page.getByLabel("Quantity").fill("10");
  await page.getByRole("button", { name: "Apply change" }).click();
  await page.getByRole("status").filter({ hasText: "applied to this scenario" }).waitFor();
  assert.notEqual(
    await page.getByRole("row").filter({ hasText: "Food" }).last().innerText(),
    baseline,
    "scenario demand should update",
  );
  await page.getByRole("button", { name: "Reset scenario" }).click();
  await page.getByRole("status").filter({ hasText: "reset to baseline" }).waitFor();
  assert.equal(
    await page.getByRole("row").filter({ hasText: "Food" }).last().innerText(),
    baseline,
    "reset should restore the baseline",
  );
  await page
    .getByLabel("Scenario action")
    .selectOption({ label: "Report a road blockage" });
  await page.getByRole("button", { name: "Apply change" }).click();
  await page.getByRole("status").filter({ hasText: "applied to this scenario" }).waitFor();
  await page
    .getByLabel("Scenario action")
    .selectOption({ label: "Reduce inventory" });
  await page.getByLabel("Quantity").fill("999");
  await page.getByRole("button", { name: "Apply change" }).click();
  await page.getByRole("status").filter({ hasText: "applied to this scenario" }).waitFor();

  const widths = [];
  for (const width of [360, 390, 768, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const result = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(result.document <= result.viewport, "horizontal overflow at " + width);
    widths.push(width);
  }
  assert.deepEqual(staffRequests, [], "public app must not call staff endpoints");
  assert.deepEqual(pageErrors, [], "public routes must not throw browser errors");
  assert.deepEqual(consoleErrors, [], "public routes must not log console errors");
  console.log(
    `Passed public routes, resource edit, local partnership, isolated/reset scenarios, hidden staff routes, no staff API calls or console errors, and responsive widths ${widths.join(", ")}.`,
  );
} finally {
  await browser?.close();
  await server.close();
}
