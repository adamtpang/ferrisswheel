import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

test("journal works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  // Yesterday already has a page, so writing today makes a 2-day streak.
  await openTool(page, "Journal", "/journal");
  await page.evaluate((date) => {
    const t = new Date().toISOString();
    const blank = ["", "", ""];
    localStorage.setItem(
      "ferrisswheel-journal-v1",
      JSON.stringify([{ date, createdAt: t, updatedAt: t, grateful: ["Old friend", "", ""], great: blank, iam: "", good: blank, better: "" }]),
    );
  }, key(yesterday));
  await page.reload();
  await expect(page.getByText("Five minutes, morning and night.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Today's page" }).click();
  await expect(page).toHaveURL(new RegExp(`/journal/${key(now)}$`));
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
  await expect(page.getByText("Nothing written yet")).toBeVisible();

  // Morning. Enter walks through every field.
  await page.getByRole("button", { name: "Morning", exact: true }).click();
  await page.getByRole("textbox", { name: "I am grateful for 1", exact: true }).fill("My sister's advice");
  await page.getByRole("textbox", { name: "I am grateful for 1", exact: true }).press("Enter");
  await expect(page.getByRole("textbox", { name: "I am grateful for 2", exact: true })).toBeFocused();
  await page.getByRole("textbox", { name: "I am grateful for 2", exact: true }).fill("A free afternoon");
  await page.getByRole("textbox", { name: "I am grateful for 2", exact: true }).press("Enter");
  await page.getByRole("textbox", { name: "I am grateful for 3", exact: true }).fill("Good coffee");
  await page.getByRole("textbox", { name: "I am grateful for 3", exact: true }).press("Enter");
  await expect(page.getByRole("textbox", { name: "What would make today great 1", exact: true })).toBeFocused();
  await page.getByRole("textbox", { name: "What would make today great 1", exact: true }).fill("Ship the audit tool");
  await page.getByRole("textbox", { name: "Today I am", exact: true }).fill("Calm and focused");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  // Evening.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("textbox", { name: "Good things that happened today 1", exact: true }).fill("Long walk at sunset");
  await page.getByRole("textbox", { name: "What would have made today better?", exact: true }).fill("Less phone before bed");

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("1. My sister's advice");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toBe(`journal-${key(now)}.md`);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["## Morning", "3. Good coffee", "1. Ship the audit tool", "**Today I am** Calm and focused", "1. Long walk at sunset", "Less phone before bed"]) {
    expect(md).toContain(s);
  }

  // Survives a reload; previous day opens yesterday's page.
  await page.reload();
  await page.getByRole("button", { name: "Morning", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "I am grateful for 2", exact: true })).toHaveValue("A free afternoon");
  await page.getByRole("link", { name: "Previous day" }).click();
  await expect(page).toHaveURL(new RegExp(`/journal/${key(yesterday)}$`));
  await page.getByRole("button", { name: "Morning", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "I am grateful for 1", exact: true })).toHaveValue("Old friend");
  await page.getByRole("link", { name: "Next day" }).click();
  await expect(page).toHaveURL(new RegExp(`/journal/${key(now)}$`));
  // After moving between days, Enter still moves focus within the visible page.
  await page.getByRole("button", { name: "Morning", exact: true }).click();
  await page.getByRole("textbox", { name: "I am grateful for 1", exact: true }).press("Enter");
  await expect(page.getByRole("textbox", { name: "I am grateful for 2", exact: true })).toBeFocused();

  // Home shows the streak and both days, then delete today.
  await page.getByRole("link", { name: "All days" }).click();
  await expect(page.getByText("Five minutes, morning and night. 2 days in a row.")).toBeVisible();
  const rows = page.getByRole("link", { name: /done$/ });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("2/2");
  await rows.first().click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this page" }).click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.getByRole("link", { name: /done$/ })).toHaveCount(1);

  // A bad date is handled.
  await page.goto("/journal/2026-02-31");
  await expect(page.getByText("That is not a date.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["sister", "Good coffee", "Long walk", "Less phone"])).toEqual([]);
});
