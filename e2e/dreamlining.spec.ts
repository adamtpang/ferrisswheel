import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("dreamlining works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Dreamline", "/dreamline");
  await page.getByRole("button", { name: "New dreamline" }).click();
  await expect(page).toHaveURL(/\/dreamline\/[\w-]+$/);

  // Step 1: Dreams. Enter adds a row; a Being moves to its action field.
  await page.getByRole("group", { name: "Timeline" }).getByRole("button", { name: "6 months" }).click();
  await page.getByLabel("Having 1", { exact: true }).fill("Racing motorcycle");
  await page.getByLabel("Having 1", { exact: true }).press("Enter");
  await page.getByLabel("Having 2", { exact: true }).fill("Home studio");
  await page.getByLabel("Being 1", { exact: true }).fill("Fluent in Spanish");
  await page.getByLabel("Being 1", { exact: true }).press("Enter");
  await expect(page.getByLabel("What would show you got there, for being 1", { exact: true })).toBeFocused();
  await page.getByLabel("What would show you got there, for being 1", { exact: true }).fill("Talk with a native speaker");
  await page.getByLabel("Doing 1", { exact: true }).fill("Visit Japan");
  await page.getByLabel("Doing 1", { exact: true }).press("Enter");
  await page.getByLabel("Doing 2", { exact: true }).fill("Learn to surf");
  await page.getByRole("button", { name: "Next" }).click();

  // Step 2: Pick 4. The fifth is blocked.
  for (const d of ["Racing motorcycle", "Home studio", "Fluent in Spanish", "Visit Japan"]) {
    await page.getByRole("button", { name: `Pick ${d}` }).click();
  }
  await expect(page.getByText(/4\s*of 4/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pick Learn to surf" })).toBeDisabled();
  await page.getByRole("button", { name: "Next" }).click();

  // Step 3: Cost. 300/mo + 3,000 once + 100/mo + 1,800 once over 6 months, expenses 2,000.
  // A = 300 + 500 = 800, B = 100, C = 300, buffered = 2,600, TMI = 3,800, TDI = 127.
  const cost = (name: string) => page.getByLabel(name, { exact: true });
  await cost("Racing motorcycle").fill("300");
  await cost("Home studio").fill("3,000");
  await cost("Talk with a native speaker").fill("100");
  await cost("Visit Japan").fill("$1800");
  await expect(cost("Visit Japan")).toHaveValue("1800");
  const often = page.getByRole("group", { name: "How often" });
  await often.nth(1).getByRole("button", { name: "once" }).click();
  await often.nth(3).getByRole("button", { name: "once" }).click();
  await page.getByLabel("Your monthly expenses now", { exact: true }).fill("2000");
  await expect(page.getByText("$500 a month over 6 months")).toBeVisible();
  await expect(page.getByText("$3,800", { exact: true })).toBeVisible();
  await expect(page.getByText(/That is\s*\$127\s*a day/)).toBeVisible();

  // 12 months halves the one-time costs: A = 300 + 250, C = 150, TMI = 3,400.
  await page.getByRole("button", { name: "Dreams" }).click();
  await page.getByRole("group", { name: "Timeline" }).getByRole("button", { name: "12 months" }).click();
  await page.getByRole("button", { name: "Cost" }).click();
  await expect(page.getByText("$3,400", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Dreams" }).click();
  await page.getByRole("group", { name: "Timeline" }).getByRole("button", { name: "6 months" }).click();

  // Step 4: Steps, then export.
  await page.getByRole("button", { name: "Steps" }).click();
  await page.locator("#step-having-0-0").fill("Book a test ride");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Target monthly income: $3,800");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^dreamline-.*\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["Racing motorcycle", "Home studio ($3,000 once)", "Learn to surf", "Target monthly income: $3,800", "Book a test ride"]) {
    expect(md).toContain(s);
  }

  // Survives a reload, shows on the home page, then delete.
  await page.reload();
  await page.getByRole("button", { name: "Steps" }).click();
  await expect(page.locator("#step-having-0-0")).toHaveValue("Book a test ride");
  await page.getByRole("link", { name: "All dreamlines" }).click();
  const row = page.getByRole("link", { name: /Racing motorcycle, Home studio/ });
  await expect(row).toContainText("$3,800");
  await row.click();
  await page.getByRole("button", { name: "Steps" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete dreamline" }).click();
  await expect(page).toHaveURL(/\/dreamline$/);
  await expect(page.getByRole("link", { name: /Racing motorcycle/ })).toHaveCount(0);

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Racing motorcycle", "Fluent in Spanish", "Book a test ride"])).toEqual([]);
});
