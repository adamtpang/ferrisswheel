import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("80/20 audit works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "80/20", "/audit");
  await expect(page.getByText("None yet. Redo it monthly.")).toBeVisible();
  await page.getByRole("button", { name: "New audit" }).click();
  await expect(page).toHaveURL(/\/audit\/[\w-]+$/);

  // Step 1: List. Enter walks name, good, trouble, then adds the next row.
  await page.getByRole("group", { name: "Common areas" }).getByRole("button", { name: "Clients" }).click();
  await expect(page.locator("#area")).toHaveValue("Clients");
  const rows: [string, string, string][] = [
    ["Acme", "5,000", "2"],
    ["Beta", "$3000", "1"],
    ["Gamma", "800", "9"],
    ["Delta", "700", "8"],
    ["Echo", "500", "1"],
  ];
  for (const [i, [name, good, trouble]] of rows.entries()) {
    await page.locator(`#item-${i}-name`).fill(name);
    await page.locator(`#item-${i}-name`).press("Enter");
    await expect(page.locator(`#item-${i}-good`)).toBeFocused();
    await page.locator(`#item-${i}-good`).fill(good);
    await page.locator(`#item-${i}-good`).press("Enter");
    await page.locator(`#item-${i}-trouble`).fill(trouble);
    if (i < rows.length - 1) {
      await page.locator(`#item-${i}-trouble`).press("Enter");
      await expect(page.locator(`#item-${i + 1}-name`)).toBeFocused();
    }
  }

  // Step 2: the few that bring 80% of each.
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("2 of 5 bring 80% of the good.")).toBeVisible();
  await expect(page.getByText("2 of 5 bring 81% of the trouble.")).toBeVisible();

  // Step 3: decide.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("group", { name: "Decision for Acme" }).getByRole("button", { name: "More" }).click();
  await page.getByRole("group", { name: "Decision for Gamma" }).getByRole("button", { name: "Cut" }).click();
  await expect(page.getByRole("group", { name: "Decision for Gamma" }).getByRole("button", { name: "Cut" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("What do your best ones have in common?").fill("Pay on time, clear scope");

  // Step 4: not-to-do list, then export.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Not-to-do 1", { exact: true }).fill("Check email before 11am");
  await page.getByRole("button", { name: "Add what you cut (1)" }).click();
  await expect(page.getByLabel("Not-to-do 2", { exact: true })).toHaveValue("Stop: Gamma");
  await expect(page.getByRole("button", { name: /Add what you cut/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("2 of 5 account for 80%.");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^80-20-audit-.*\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["# 80/20 audit: Clients", "- Acme (50%)", "- Gamma (43%)", "- Acme: More", "- Gamma: Cut", "- Beta: Undecided", "Pay on time", "- Stop: Gamma"]) {
    expect(md).toContain(s);
  }

  // Survives a reload, shows on the home page, then delete.
  await page.reload();
  await expect(page.locator("#item-2-name")).toHaveValue("Gamma");
  await page.getByRole("link", { name: "All audits" }).click();
  const row = page.getByRole("link", { name: /Clients/ });
  await expect(row).toContainText("2 of 5");
  await row.click();
  await page.getByRole("button", { name: "Not-to-do" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete audit" }).click();
  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByText("None yet. Redo it monthly.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Acme", "Gamma", "Check email before 11am", "Pay on time"])).toEqual([]);
});
