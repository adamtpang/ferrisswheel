import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("fear-setting works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Fear-setting", "/fear-setting");
  await expect(page.getByText("None yet. Redo it every 3 months.")).toBeVisible();

  // Start a run.
  await page.getByRole("button", { name: "New fear-setting" }).click();
  await expect(page).toHaveURL(/\/run\/[\w-]+$/);

  // Step 1: Fears. Enter adds a row.
  await page.getByLabel("What if I...?").fill("open a bakery");
  await page.locator("#fear-0-define").fill("Lose my savings");
  await page.locator("#fear-0-prevent").fill("Start with a market stall");
  await page.locator("#fear-0-repair").fill("Go back to contracting");
  await page.locator("#fear-0-repair").press("Enter");
  await expect(page.locator("#fear-1-define")).toBeVisible();
  await page.locator("#fear-1-define").fill("Nobody comes");
  await page.getByRole("button", { name: "Next" }).click();

  // Step 2: Benefits.
  await page.getByLabel("Benefits").fill("Learn retail, meet neighbours");
  await page.getByRole("button", { name: "Next" }).click();

  // Step 3: Cost of inaction.
  await page.getByLabel("In 6 months").fill("Still restless");
  await page.getByLabel("In 12 months").fill("Another year at a desk");
  await page.getByLabel("In 3 years").fill("Regret");
  await page.getByRole("button", { name: "Next" }).click();

  // Step 4: Result. Sliders by keyboard.
  const worst = page.getByRole("slider", { name: "Worst case impact" });
  await worst.focus();
  await worst.press("Home");
  await worst.press("ArrowRight");
  await worst.press("ArrowRight");
  const upside = page.getByRole("slider", { name: "Upside impact" });
  await upside.focus();
  await upside.press("End");
  await upside.press("ArrowLeft");
  await upside.press("ArrowLeft");
  await expect(page.getByText(/Risking a\s*3\s*of pain for an\s*8\s*of upside\./)).toBeVisible();
  await page.getByLabel("Smallest first step").fill("Price three ovens");
  await page.getByLabel("When").fill("Saturday");

  // Copy and download the Markdown.
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("open a bakery");
  expect(copied).toContain("Lose my savings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^fear-setting-.*\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["open a bakery", "Lose my savings", "Start with a market stall", "Learn retail", "Regret", "Price three ovens"]) {
    expect(md).toContain(s);
  }

  // Survives a reload.
  await page.reload();
  await page.getByRole("button", { name: "Fears" }).click();
  await expect(page.getByLabel("What if I...?")).toHaveValue("open a bakery");
  await expect(page.locator("#fear-1-define")).toHaveValue("Nobody comes");

  // Shows on the home page.
  await page.getByRole("link", { name: "All fear-settings" }).click();
  const row = page.getByRole("link", { name: /What if I open a bakery\?/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText("3 vs 8");

  // Delete it.
  await row.click();
  await page.getByRole("button", { name: "Result" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete run" }).click();
  await expect(page).toHaveURL(/\/fear-setting$/);
  await expect(page.getByText("None yet. Redo it every 3 months.")).toBeVisible();

  // Nothing typed ever left the device.
  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["open a bakery", "Lose my savings", "Price three ovens"])).toEqual([]);
});
