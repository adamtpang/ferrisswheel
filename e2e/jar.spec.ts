import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("good things jar works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Jar", "/jar");
  const pullOne = page.getByRole("button", { name: "Pull one out" });
  await expect(page.getByText("0 in the jar")).toBeVisible();
  await expect(pullOne).toBeDisabled();

  // Drop two notes in: Enter drops, blank cannot.
  const note = page.getByLabel("Something good that happened");
  const dropIt = page.getByRole("button", { name: "Drop it in" });
  await expect(dropIt).toBeDisabled();
  await note.fill("Finished the river swim");
  await note.press("Enter");
  await expect(note).toHaveValue("");
  await note.fill("Dinner with Maya ran three hours");
  await dropIt.click();
  await expect(page.getByText("2 in the jar")).toBeVisible();

  // Pull one out, then another: with two notes, the next pull is always the other one.
  await page.reload();
  await expect(page.getByText("2 in the jar")).toBeVisible();
  await pullOne.click();
  const card = page.locator("figure blockquote");
  const first = await card.textContent();
  expect(["Finished the river swim", "Dinner with Maya ran three hours"]).toContain(first);
  for (let i = 0; i < 3; i++) {
    const before = await card.textContent();
    await page.getByRole("button", { name: "Pull another" }).click();
    await expect(card).not.toHaveText(before!);
  }

  // Everything in the jar, export, then take one out.
  await page.getByText("See everything in the jar").click();
  const list = page.getByRole("list", { name: "Everything in the jar" }).getByRole("listitem");
  await expect(list).toHaveText([/Dinner with Maya/, /river swim/]);
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("# Good things jar");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^good-things-jar-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  expect(md).toContain("2 notes.");
  expect(md).toMatch(/- \d{4}-\d\d-\d\d: Finished the river swim/);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Remove: Finished the river swim" }).click();
  await expect(page.getByText("1 in the jar")).toBeVisible();

  // The overview counts it; then empty the jar.
  await page.getByRole("navigation", { name: "Tools" }).getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("region", { name: "The tools" }).getByRole("link").filter({ hasText: "Good things jar" })).toContainText("1 in the jar");
  await page.evaluate(() => localStorage.removeItem("ferrisswheel-jar-v1"));

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["river swim", "Maya"])).toEqual([]);
});
