import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

const sortAs = (page: Page, item: string, s: string) =>
  page.getByRole("group", { name: `Sort ${item}`, exact: true }).getByRole("button", { name: s, exact: true }).click();

test("overwhelm reset works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Reset", "/reset");
  await page.getByRole("button", { name: "Start a reset" }).click();
  await expect(page).toHaveURL(/\/reset\/[\w-]+$/);

  // Body: the first unmet check is the thing to fix first.
  await expect(page.getByText("Plan an early night.", { exact: false })).toBeVisible();
  await page.getByRole("checkbox", { name: "Slept enough last night" }).check();
  await expect(page.getByText("Eat something real first.")).toBeVisible();
  await page.getByRole("checkbox", { name: "Eaten in the last few hours" }).check();
  await expect(page.getByText("Drink a full glass of water.")).toBeVisible();

  // Dump: Enter adds a row.
  await page.getByRole("button", { name: "Next" }).click();
  const items = ["Reply to the landlord", "Fix the bike", "Cousin's wedding drama", "Reorganise the bookshelf", "Tax return"];
  for (const [i, text] of items.entries()) {
    const box = page.getByRole("textbox", { name: `Item ${i + 1}`, exact: true });
    await box.fill(text);
    if (i < items.length - 1) {
      await box.press("Enter");
      await expect(page.getByRole("textbox", { name: `Item ${i + 2}`, exact: true })).toBeFocused();
    }
  }

  // Sort.
  await page.getByRole("button", { name: "Next" }).click();
  await sortAs(page, "Reply to the landlord", "Now");
  await sortAs(page, "Fix the bike", "Later");
  await sortAs(page, "Tax return", "Later");
  await sortAs(page, "Cousin's wedding drama", "Not mine");
  await sortAs(page, "Reorganise the bookshelf", "Drop");
  await expect(page.getByText("1 now · 2 later · 2 let go")).toBeVisible();

  // Focus: pick the one Now item as the sentence.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Use Reply to the landlord" }).click();
  await expect(page.getByLabel("For the next hour, I will")).toHaveValue("Reply to the landlord");
  await page.getByLabel("For the next hour, I will").fill("reply to the landlord, then walk");
  await page.reload();
  await page.getByRole("button", { name: "Focus", exact: true }).click();
  await expect(page.getByLabel("For the next hour, I will")).toHaveValue("reply to the landlord, then walk");
  await expect(page.getByText("Cousin's wedding drama")).toBeVisible();

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("**Next:** reply to the landlord, then walk");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^reset-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["- [x] Slept enough last night", "- [ ] Had water recently", "## Now\n\n- Reply to the landlord", "## Not mine to carry\n\n- Cousin's wedding drama", "## Dropped\n\n- Reorganise the bookshelf"]) {
    expect(md).toContain(s);
  }

  // The tool page lists it; then delete.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page).toHaveURL(/\/reset$/);
  const row = page.getByRole("link", { name: /reply to the landlord, then walk/ });
  await expect(row).toContainText("5 on your mind");
  await expect(row).toContainText("let go");
  await row.click();
  await page.getByRole("button", { name: "Focus", exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this reset" }).click();
  await expect(page).toHaveURL(/\/reset$/);
  await expect(page.getByText("None yet.", { exact: false })).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["landlord", "wedding drama", "bookshelf"])).toEqual([]);
});
