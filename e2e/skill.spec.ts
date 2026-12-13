import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("skill planner works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Skills", "/skill");
  await page.getByRole("button", { name: "New skill plan" }).click();
  await expect(page).toHaveURL(/\/skill\/[\w-]+$/);

  // Skill.
  await page.getByLabel("Skill", { exact: true }).fill("Swimming");
  await page.getByLabel("Good enough means").fill("Swim 500 m without stopping");
  await page.getByRole("button", { name: "8", exact: true }).click();
  await expect(page.getByRole("button", { name: "8", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Starting").fill("2027-01-04");

  // Pieces: list four, star three; a fourth star is blocked.
  await page.getByRole("button", { name: "Next" }).click();
  const pieces = ["Breathing", "Freestyle arms", "Kicking"];
  for (const [i, text] of pieces.entries()) await page.getByLabel(`Piece ${i + 1}`, { exact: true }).fill(text);
  await page.getByLabel("Piece 3", { exact: true }).press("Enter");
  await page.getByLabel("Piece 4", { exact: true }).fill("Turns");
  for (const text of pieces) await page.getByRole("button", { name: `Key: ${text}` }).click();
  await expect(page.getByText("3 of 3 key pieces")).toBeVisible();
  await expect(page.getByRole("button", { name: "Key: Turns" })).toBeDisabled();
  await page.getByRole("button", { name: "Remove Turns" }).click();
  await expect(page.getByLabel("Piece 4", { exact: true })).toHaveCount(0);

  // Order: starred order first, then move Kicking up.
  await page.getByRole("button", { name: "Next" }).click();
  const order = page.getByRole("list", { name: "Practice order" }).getByRole("listitem");
  await expect(order).toHaveText([/Breathing/, /Freestyle arms/, /Kicking/]);
  await page.getByRole("button", { name: "Move Kicking up" }).click();
  await expect(order).toHaveText([/Breathing/, /Kicking/, /Freestyle arms/]);
  await expect(page.getByRole("button", { name: "Move Breathing up" })).toBeDisabled();

  // Stake.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("If I skip a practice, I will").fill("Pay Sam $20");
  await page.getByLabel("Who checks on me").fill("Sam");

  // Plan: 8 weeks is 56 days, a checkpoint every 7, each on one key piece in order; 3 to 5 are the dip.
  await page.getByRole("button", { name: "Next" }).click();
  const stops = page.getByRole("list", { name: "Checkpoints" }).getByRole("listitem");
  await expect(stops).toHaveCount(8);
  await expect(stops.nth(0)).toContainText("1 · Day 7 · Jan 11");
  await expect(stops.nth(0)).toContainText("Breathing");
  await expect(stops.nth(3)).toContainText("The dip");
  await expect(stops.nth(3)).toContainText("Kicking");
  await expect(stops.nth(7)).toContainText("8 · Day 56 · Mar 1");
  await expect(stops.nth(7)).toContainText("Freestyle arms");
  await expect(stops.filter({ hasText: "The dip" })).toHaveCount(3);
  await page.getByRole("checkbox", { name: "Checkpoint 1 reached" }).check();
  await page.getByRole("checkbox", { name: "Checkpoint 2 reached" }).check();
  await page.getByLabel("Checkpoint 1 note").fill("Felt slow");
  await page.reload();
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(page.getByText("2 of 8 reached.")).toBeVisible();
  await expect(page.getByLabel("Checkpoint 1 note")).toHaveValue("Felt slow");

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("# Skill plan: Swimming");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^skill-plan-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of [
    "8 weeks from 2027-01-04. Goal: Swim 500 m without stopping",
    "- Breathing (key)",
    "2. Kicking",
    "If I skip practice: Pay Sam $20",
    "## Checkpoints (2 of 8 reached)",
    "- [x] 1. Day 7, Jan 11: Breathing. Felt slow",
  ]) {
    expect(md).toContain(s);
  }

  // The tool page lists it; then delete.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page).toHaveURL(/\/skill$/);
  const row = page.getByRole("link", { name: /Swimming/ });
  await expect(row).toContainText("From 2027-01-04 · 8 weeks");
  await row.click();
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this plan" }).click();
  await expect(page).toHaveURL(/\/skill$/);
  await expect(page.getByText("None yet.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Swimming", "Pay Sam"])).toEqual([]);
});
