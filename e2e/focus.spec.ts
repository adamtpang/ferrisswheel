import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

test("today's one thing works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  // A fake clock, so a 25-minute focus block can be run in a moment.
  await page.clock.install();
  await openTool(page, "One thing", "/focus");
  await expect(page.getByText("None yet.")).toBeVisible();
  await page.getByRole("button", { name: "Plan today" }).click();
  const now = new Date(await page.evaluate(() => Date.now()));
  await expect(page).toHaveURL(new RegExp(`/focus/${key(now)}$`));
  await expect(page.getByText("Nothing written yet")).toBeVisible();

  // List: Enter adds a row.
  const tasks = ["Answer email", "Send the proposal", "Fix the leaky tap", "Write the launch post"];
  for (const [i, text] of tasks.entries()) {
    const box = page.getByRole("textbox", { name: `Task ${i + 1}`, exact: true });
    await box.fill(text);
    if (i < tasks.length - 1) {
      await box.press("Enter");
      await expect(page.getByRole("textbox", { name: `Task ${i + 2}`, exact: true })).toBeFocused();
    }
  }

  // Pick: at most two, then choose which goes first.
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Pick Send the proposal" }).click();
  await page.getByRole("button", { name: "Pick Write the launch post" }).click();
  await expect(page.getByText("2 of 2 picked")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pick Answer email" })).toBeDisabled();
  await page.getByRole("button", { name: "Do Write the launch post first" }).click();
  await expect(page.getByRole("button", { name: "Do Write the launch post first" })).toHaveAttribute("aria-pressed", "true");

  // Focus: the one thing, then a 25-minute block that survives a pause and a reload.
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Write the launch post" })).toBeVisible();
  const timer = page.getByRole("timer", { name: "Time left" });
  await expect(timer).toHaveText("50:00");
  await page.getByRole("button", { name: "25 min" }).click();
  await expect(timer).toHaveText("25:00");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "25 min" })).toBeDisabled();
  // The fake clock still ticks in real time between steps, so allow a few seconds of slack.
  await page.clock.fastForward("10:00");
  await expect(timer).toHaveText(/^1[45]:\d\d$/);
  await expect(page).toHaveTitle(/^1[45]:\d\d · focus$/);
  await page.getByRole("button", { name: "Pause" }).click();
  const paused = await timer.textContent();
  await page.clock.fastForward("05:00");
  await expect(timer).toHaveText(paused!);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.reload();
  await expect(timer).toHaveText(/^1[45]:\d\d$/);
  await page.clock.fastForward("15:01");
  await expect(timer).toHaveText("25:00");
  await expect(page.getByText("1 block finished today.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();

  // Done: tick off the one thing.
  await page.getByRole("checkbox", { name: "Write the launch post" }).check();

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("**The one thing:** Write the launch post (done)");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toBe(`one-thing-${key(now)}.md`);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["- [x] Write the launch post", "- [ ] Send the proposal", "Focus blocks finished: 1", "- Answer email", "- Fix the leaky tap"]) {
    expect(md).toContain(s);
  }

  // The tool page lists the day, then delete.
  await page.getByRole("link", { name: "All plans" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  const row = page.getByRole("link", { name: /Write the launch post/ });
  await expect(row).toContainText("1/2");
  await expect(row).toContainText("1 block");
  await row.click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this plan" }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByText("None yet.")).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["launch post", "proposal", "leaky tap"])).toEqual([]);
});
