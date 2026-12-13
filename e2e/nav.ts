import { expect, type Page } from "@playwright/test";

/** Opens a tool the way a person would: from the overview, by its pill in the glass nav bar. */
export async function openTool(page: Page, pill: string, path: string) {
  await page.goto("/");
  const link = page.getByRole("navigation", { name: "Tools" }).getByRole("link", { name: pill, exact: true });
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(link).toHaveAttribute("aria-current", "page");
}
