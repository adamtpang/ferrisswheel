import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

test("self-interview works end to end, compares with last year, and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);

  // Last year's interview is already on the device.
  await openTool(page, "Interview", "/interview");
  await expect(page.getByText("None yet. Redo it every year and compare.")).toBeVisible();
  await page.evaluate(() => {
    const t = new Date();
    t.setFullYear(t.getFullYear() - 1);
    const answers = Array(11).fill("");
    answers[0] = "The Old Man and the Sea";
    localStorage.setItem(
      "ferrisswheel-interviews-v1",
      JSON.stringify([{ id: "last-year", createdAt: t.toISOString(), updatedAt: t.toISOString(), answers }]),
    );
  });
  await page.reload();

  await page.getByRole("button", { name: "New interview" }).click();
  await expect(page).toHaveURL(/\/interview\/[\w-]+$/);
  await expect(page.getByText("Question 1 of 11")).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();

  // Answer 1, skip 2 and 3, answer 4, then jump straight to 11.
  await page.getByLabel("Which book have you given away most").fill("Meditations");
  await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByText("Question 4 of 11")).toBeVisible();
  await page.getByLabel("giant billboard").fill("Go outside");
  await page.getByRole("button", { name: "Question 11", exact: true }).click();
  await page.getByLabel("overwhelmed").fill("Walk, then write a list");
  await expect(page.getByText("3 of 11 answered")).toBeVisible();
  await expect(page.getByRole("button", { name: "Question 4, answered" })).toBeVisible();

  // Review shows last year's answer beside this one; Edit goes back to a question.
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("Meditations", { exact: true })).toBeVisible();
  await expect(page.getByText(/The Old Man and the Sea/)).toBeVisible();
  await expect(page.getByText("Skipped")).toHaveCount(8);
  await page.getByRole("button", { name: "Edit answer 2" }).click();
  await expect(page.getByText("Question 2 of 11")).toBeVisible();
  await page.getByLabel("under $100").fill("A good kettle");
  await page.getByRole("button", { name: "Review" }).click();

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Meditations");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^self-interview-.*\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["## 1. Which book", "Meditations", ": The Old Man and the Sea", "A good kettle", "Go outside", "Walk, then write a list"]) {
    expect(md).toContain(s);
  }
  expect(md).not.toContain("## 3.");

  // Survives a reload, shows on the home page, then delete.
  await page.reload();
  await page.getByRole("button", { name: "Question 4, answered" }).click();
  await expect(page.getByLabel("giant billboard")).toHaveValue("Go outside");
  await page.getByRole("link", { name: "All interviews" }).click();
  const year = new Date().getFullYear();
  const row = page.getByRole("link", { name: new RegExp(`^${year} self-interview`) });
  await expect(row).toContainText("4 of 11");
  await row.click();
  await page.getByRole("button", { name: "Review" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete interview" }).click();
  await expect(page).toHaveURL(/\/interview$/);
  await expect(page.getByRole("link", { name: /self-interview/ })).toHaveCount(1);

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Meditations", "kettle", "Go outside", "write a list"])).toEqual([]);
});
