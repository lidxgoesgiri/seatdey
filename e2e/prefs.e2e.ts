import { expect, test } from "@playwright/test";

const DARK = /(^|\s)dark(\s|$)/;

test("dark mode turns on from the header and survives a reload", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(DARK);

  await page.getByRole("button", { name: "Switch to dark mode", exact: true }).click();
  await expect(html).toHaveClass(DARK);

  await page.reload();
  await expect(html).toHaveClass(DARK);
  // The stored theme is read again after the reload, so the toggle now offers the way back.
  await page.getByRole("button", { name: "Switch to light mode", exact: true }).click();
  await expect(html).not.toHaveClass(DARK);
});

test("Pidgin, picked in the phone menu, survives a reload, and English comes back", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const language = page.getByRole("dialog").getByRole("group", { name: "Language", exact: true });
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "What SeatDey is", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await language.getByRole("button", { name: "Pidgin", exact: true }).click();
  await expect(html).toHaveAttribute("lang", "pcm");
  await expect(language.getByRole("button", { name: "Pidgin", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Wetin SeatDey be", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What SeatDey is", exact: true })).toHaveCount(0);

  await page.reload();
  await expect(html).toHaveAttribute("lang", "pcm");
  await expect(page.getByRole("heading", { name: "Wetin SeatDey be", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await language.getByRole("button", { name: "EN", exact: true }).click();
  await expect(html).toHaveAttribute("lang", "en");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "What SeatDey is", exact: true })).toBeVisible();
});
