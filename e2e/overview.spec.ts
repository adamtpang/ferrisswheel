import { expect, test } from "@playwright/test";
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
  ["Journal", "/journal", "Journal"],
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
  await expect(cards).toHaveCount(10);
  await expect(page.getByText("Everything stays in this browser. No account, no tracking.")).toBeVisible();

  // Every pill opens its tool, marks itself current, and stays in view.
  for (const [pill, path, title] of PILLS) {
    const link = nav.getByRole("link", { name: pill, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(link).toBeInViewport();
    // The sliding blue shape has settled under the current pill.
    await expect
      .poll(async () => {
        const [l, p] = await Promise.all([link.boundingBox(), nav.locator("li[aria-hidden]").boundingBox()]);
        return l && p ? Math.abs(l.x - p.x) + Math.abs(l.width - p.width) : 999;
      })
      .toBeLessThan(2);
  }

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
