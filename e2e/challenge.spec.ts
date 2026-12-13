import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("comfort challenges work end to end and stay on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Challenges", "/challenge");
  await page.getByRole("button", { name: "Start the challenges" }).click();
  await expect(page).toHaveURL(/\/challenge\/[\w-]+$/);

  // One at a time: the first is current, the rest are locked.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hold eye contact");
  await expect(page.getByRole("button", { name: "Challenge 2, locked" })).toBeDisabled();

  // Two tries, nerves dropping.
  await page.getByLabel("Nerves before").fill("8");
  await page.getByLabel("Nerves after").fill("5");
  await page.getByLabel("What happened (optional)").fill("Looked away first twice");
  await page.getByRole("button", { name: "Log this try" }).click();
  await page.getByLabel("Nerves before").fill("4");
  await page.getByLabel("Nerves after").fill("2");
  await page.getByLabel("What happened (optional)").fill("Held it at the cafe");
  await page.getByLabel("What happened (optional)").press("Enter");
  const tries = page.getByRole("region", { name: "Tries" });
  await expect(tries).toContainText("2 tries");
  await expect(tries).toContainText("Nerves 8 → 2");
  await expect(page.getByLabel("What happened (optional)")).toHaveValue("");

  // Done unlocks the next; skip moves past one.
  await page.getByRole("button", { name: "Done, next challenge" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start a conversation");
  await expect(page.getByRole("button", { name: "Challenge 1, done" })).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Propose, don't ask");

  // Look back at the first, survive a reload.
  await page.reload();
  await expect(page.getByText("1 of 8 done")).toBeVisible();
  await page.getByRole("button", { name: "Challenge 1, done" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hold eye contact");
  await expect(page.getByRole("region", { name: "Tries" })).toContainText("Held it at the cafe");
  await page.getByRole("button", { name: "Challenge 2, skipped" }).click();
  await page.getByRole("button", { name: "Come back to it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start a conversation");

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("1 of 8 done, 2 tries.");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^comfort-challenges-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["## 1. Hold eye contact (done)", "Nerves: 8 before the first try, 2 after the latest.", "nerves 4 to 2. Held it at the cafe", "## 2. Start a conversation\n"]) {
    expect(md).toContain(s);
  }

  // The tool page shows progress; then delete.
  await page.getByRole("link", { name: "All challenge runs" }).click();
  await expect(page).toHaveURL(/\/challenge$/);
  const row = page.getByRole("link", { name: /Now: Start a conversation/ });
  await expect(row).toContainText("2 tries");
  await expect(row).toContainText("1 of 8");
  await row.click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete these challenges" }).click();
  await expect(page).toHaveURL(/\/challenge$/);
  await expect(page.getByText("None yet.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["cafe", "Looked away"])).toEqual([]);
});
