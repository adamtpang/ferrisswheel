import { expect, type Locator, type Page } from "@playwright/test";

/** Which group pill in the nav bar holds each tool pill. */
export const GROUP_OF: Record<string, string> = {
  "One thing": "Daily",
  Journal: "Daily",
  Jar: "Daily",
  "Fear-setting": "When stuck",
  "Yes / no": "When stuck",
  Reset: "When stuck",
  Dreamline: "Planning",
  "80/20": "Planning",
  "Mini-retirement": "Planning",
  Challenges: "Planning",
  Skills: "Planning",
  Interview: "Planning",
};

/** Opens a tool the way a person would: from the overview, by its group pill, then its tool pill. */
export async function openTool(page: Page, pill: string, path: string) {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Tools" });
  await openGroup(nav, GROUP_OF[pill]);
  const link = nav.getByRole("link", { name: pill, exact: true });
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(link).toHaveAttribute("aria-current", "page");
}

/** Taps a group pill until its tools show (a tap before the page has hydrated does nothing). */
export async function openGroup(nav: Locator, name: string) {
  const group = nav.getByRole("button", { name, exact: true });
  await expect(async () => {
    if ((await group.getAttribute("aria-expanded")) !== "true") await group.click();
    await expect(group).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass();
  return group;
}
