import { expect, test } from "@playwright/test";
import { GROUP_OF, openGroup } from "./nav";
import { watchRequests } from "./privacy";

const PILLS: [string, string, string][] = [
  ["Fear-setting", "/fear-setting", "Fear-setting"],
  ["Dreamline", "/dreamline", "Dreamlining"],
  ["80/20", "/audit", "80/20 audit"],
  ["One thing", "/focus", "Today's one thing"],
  ["Yes / no", "/filter", "Yes / no filter"],
  ["Reset", "/reset", "Overwhelm reset"],
  ["Mini-retirement", "/trip", "Mini-retirement"],
  ["Challenges", "/challenge", "Comfort challenges"],
  ["Skills", "/skill", "Skill planner"],
  ["Journal", "/journal", "Journal"],
  ["Jar", "/jar", "Good things jar"],
  ["Interview", "/interview", "Self-interview"],
];

test("overview and glass nav bar reach every tool", async ({ page, baseURL }) => {
  const net = watchRequests(page);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Tools" });

  // The overview says what the site is and lists every tool.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design the life you want, one exercise at a time.");
  await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  const cards = page.getByRole("region", { name: "The tools" }).getByRole("link");
  await expect(cards).toHaveCount(12);
  for (const group of ["Daily", "When stuck", "Planning"]) await expect(page.getByRole("heading", { level: 2, name: group })).toBeVisible();
  // The bar shows the groups, not every tool, until one is opened.
  await expect(nav.getByRole("link")).toHaveCount(1);
  await expect(page.getByText("Everything stays in this browser. No account, no tracking.")).toBeVisible();

  // Every tool opens from its group, marks itself current, and stays in view. The sliding blue
  // shape settles under the group; only that group's tools show.
  const blue = nav.locator("li[aria-hidden]");
  const under = async (el: import("@playwright/test").Locator) => {
    const [a, b] = await Promise.all([el.boundingBox(), blue.boundingBox()]);
    return a && b ? Math.abs(a.x - b.x) + Math.abs(a.width - b.width) : 999;
  };
  for (const [pill, path, title] of PILLS) {
    const group = await openGroup(nav, GROUP_OF[pill]);
    await expect.poll(() => under(group)).toBeLessThan(2);
    const link = nav.getByRole("link", { name: pill, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(link).toBeInViewport();
    await expect(group).toHaveAttribute("aria-expanded", "true");
    await expect.poll(() => under(group)).toBeLessThan(2);
    const shown = Object.entries(GROUP_OF).filter(([, g]) => g === GROUP_OF[pill]).length;
    await expect(nav.getByRole("link")).toHaveCount(shown + 1);
  }

  // Peeking at another group leaves the current tool alone; tapping it again goes back.
  await nav.getByRole("button", { name: "Daily", exact: true }).click();
  await expect(nav.getByRole("link", { name: "Journal", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/interview$/);
  await nav.getByRole("button", { name: "Daily", exact: true }).click();
  await expect(nav.getByRole("link", { name: "Interview", exact: true })).toHaveAttribute("aria-current", "page");

  // The nav stays pinned and usable while the page scrolls under it.
  await page.mouse.wheel(0, 2000);
  await expect(nav).toBeInViewport();

  // Overview cards open their tools too.
  await nav.getByRole("link", { name: "Overview" }).click();
  await expect(page).toHaveURL(/\/$/);
  await cards.filter({ hasText: "Dreamlining" }).click();
  await expect(page).toHaveURL(/\/dreamline$/);

  // Inside an editor, the tool's pill stays current; the overview shows what is saved.
  await page.getByRole("button", { name: "New dreamline" }).click();
  await expect(page).toHaveURL(/\/dreamline\/[\w-]+$/);
  await expect(nav.getByRole("link", { name: "Dreamline", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByLabel("Having 1", { exact: true }).fill("Canoe");
  await nav.getByRole("link", { name: "Overview" }).click();
  await expect(cards.filter({ hasText: "Dreamlining" })).toContainText("1 saved");

  // Clean up.
  await page.evaluate(() => localStorage.removeItem("ferrisswheel-dreamlines-v1"));
  expect(net.offsite(baseURL!)).toEqual([]);
  expect(net.carrying(["Canoe"])).toEqual([]);
});
