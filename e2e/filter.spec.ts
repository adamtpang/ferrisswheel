import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openTool } from "./nav";
import { watchRequests } from "./privacy";

const Q = {
  gut: "Are you excited about it?",
  tomorrow: "Would you say yes if it were tomorrow?",
  cost: "Is it worth what you would have to drop for it?",
  regret: "Would you regret saying no a year from now?",
  guilt: "Are you saying yes mostly out of guilt or to avoid awkwardness?",
};
const answer = (page: Page, q: string, a: "Yes" | "No") =>
  page.getByRole("group", { name: q, exact: true }).getByRole("button", { name: a, exact: true }).click();
const verdict = (page: Page) => page.getByRole("region", { name: "Verdict" });

test("yes / no filter works end to end and stays on the device", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await openTool(page, "Yes / no", "/filter");
  await expect(page.getByText("None yet.", { exact: false })).toBeVisible();

  // First request: mixed answers, then one changed answer tips it to yes.
  await page.getByRole("button", { name: "New request" }).click();
  await expect(page).toHaveURL(/\/filter\/[\w-]+$/);
  await page.getByLabel("What are you being asked?").fill("Speak at the design meetup");
  await page.getByLabel("Who is asking? (optional)").fill("Sam");
  await answer(page, Q.gut, "Yes");
  await answer(page, Q.tomorrow, "No");
  await answer(page, Q.cost, "Yes");
  await answer(page, Q.regret, "No");
  await expect(verdict(page)).toContainText("Answer all five");
  await answer(page, Q.guilt, "No");
  await expect(verdict(page)).toContainText("Sleep on it");
  await answer(page, Q.tomorrow, "Yes");
  await expect(verdict(page)).toContainText("Yes");
  await page.getByRole("button", { name: "I said yes" }).click();
  await page.getByRole("link", { name: "All requests" }).click();
  await expect(page.getByRole("link", { name: /Speak at the design meetup/ })).toContainText("decided");

  // Second request: no excitement means no, whatever else.
  await page.getByRole("button", { name: "New request" }).click();
  await page.getByLabel("What are you being asked?").fill("Join the board of a charity gala");
  await answer(page, Q.gut, "No");
  await answer(page, Q.tomorrow, "Yes");
  await answer(page, Q.cost, "Yes");
  await answer(page, Q.regret, "Yes");
  await answer(page, Q.guilt, "No");
  await expect(verdict(page)).toContainText("No");
  await expect(verdict(page)).toContainText("Say no, kindly and soon.");
  await page.getByRole("button", { name: "I said no" }).click();
  await page.getByLabel("How you'll say it").fill("Thank you, I cannot take on the gala this year.");
  await page.reload();
  await expect(page.getByLabel("How you'll say it")).toHaveValue("Thank you, I cannot take on the gala this year.");
  await expect(page.getByRole("button", { name: "I said no" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("**Decision:** Said no");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^yes-no-\d{4}-\d\d-\d\d\.md$/);
  const md = readFileSync(await download.path(), "utf8");
  for (const s of ["# Yes / no: Join the board of a charity gala", `- ${Q.gut} **no**`, "**Verdict:** No", "Thank you, I cannot take on the gala"]) {
    expect(md).toContain(s);
  }

  // The tool page counts what you declined; then clean up.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page).toHaveURL(/\/filter$/);
  await expect(page.getByText("1 declined so far.")).toBeVisible();
  for (const name of [/charity gala/, /design meetup/]) {
    await page.getByRole("link", { name }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete this request" }).click();
    await expect(page).toHaveURL(/\/filter$/);
  }
  await expect(page.getByText("None yet.", { exact: false })).toBeVisible();

  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["design meetup", "charity gala", "cannot take on"])).toEqual([]);
});
