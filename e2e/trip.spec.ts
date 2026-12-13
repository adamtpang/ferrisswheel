import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("mini-retirement planner works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Mini-retirement", "/trip");
  await page.getByRole("button", { name: "New plan" }).click();
  await expect(page).toHaveURL(/\/trip\/[\w-]+$/);

  // Where.
  await page.getByLabel("Where").fill("Lisbon");
  await page.getByRole("button", { name: "3", exact: true }).click();
  await expect(page.getByRole("button", { name: "3", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Leaving in").fill("2027-03");
  await page.getByRole("textbox", { name: "What a month costs you now, at home" }).fill("2,500");

  // Costs: the examples come prefilled; add one more line.
  await page.getByRole("button", { name: "Next" }).click();
  for (const [what, cost] of [["Rent", "1200"], ["Food", "500"], ["Transport", "100"], ["Storage", "100"], ["Subscriptions", "50"], ["Flights", "900"], ["Travel insurance", "150"]]) {
    await page.getByRole("textbox", { name: `${what} cost`, exact: true }).fill(cost);
  }
  const there = page.getByRole("group", { name: "Living there, per month" });
  await expect(there).toContainText("$1,800");
  await page.getByRole("button", { name: "Remove Visa" }).click();
  await expect(page.getByRole("group", { name: "One-off costs" })).toContainText("$1,050");

  // Numbers: 3 x (1,800 + 150) + 1,050 = 6,900, vs 7,500 at home.
  await page.getByRole("button", { name: "Next" }).click();
  const totals = page.getByRole("group", { name: "Totals" });
  await expect(totals).toContainText("$1,950");
  await expect(totals).toContainText("$6,900");
  await expect(totals).toContainText("$600 less than staying home");
  // Runway: (8,000 - 1,050) / (1,950 - 500) = 4.79 months.
  await page.getByRole("textbox", { name: "Savings set aside" }).fill("8000");
  await page.getByRole("textbox", { name: "Income while away, a month" }).fill("500");
  await expect(page.getByText("4.7 months")).toBeVisible();
  await expect(page.getByText(", enough for the 3.")).toBeVisible();
  await page.getByRole("textbox", { name: "Income while away, a month" }).fill("2000");
  await expect(page.getByText("Indefinitely")).toBeVisible();
  await page.getByRole("textbox", { name: "Income while away, a month" }).fill("500");

  // Go: tick two, reload, still ticked.
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText(/0 of 8 done\./)).toBeVisible();
  await page.getByRole("checkbox", { name: "Pick dates and book the flight out" }).check();
  await page.getByRole("checkbox", { name: "Buy travel and health insurance" }).check();
  await page.reload();
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(page.getByText(/2 of 8 done\./)).toBeVisible();
  await expect(page.getByRole("link", { name: /Fear-set it/ })).toHaveAttribute("href", "/fear-setting");

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("# Mini-retirement: Lisbon, 3 months");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^mini-retirement-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["Starting 2027-03.", "- Rent: $1,200", "- The whole trip: $6,900", "- Difference: $600 less than staying home", "- Savings last there: 4.7 months", "- [x] Buy travel and health insurance"]) {
    expect(md).toContain(s);
  }

  // The tool page lists it; then delete.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page).toHaveURL(/\/trip$/);
  const row = page.getByRole("link", { name: /Lisbon, 3 months/ });
  await expect(row).toContainText("$6,900");
  await expect(row).toContainText("2 of 8 ready");
  await row.click();
  await page.getByRole("button", { name: "Go", exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this plan" }).click();
  await expect(page).toHaveURL(/\/trip$/);
  await expect(page.getByText("None yet.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Lisbon"])).toEqual([]);
});
