import { expect, test } from "@playwright/test";
import { loadDataset } from "@/data/load";
import { profile } from "@/engine/fixtures";
import { decodeShare, encodeShare } from "@/lib/share";

const SCIENCE: [string, string, string] = ["biology", "chemistry", "physics"];

test("the health endpoint reports the dataset", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect((await res.json()).coverage.programmes).toBeGreaterThan(0);
});

test("a Pidgin message typed on the landing page is read into the form and checked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the example" }).click();
  // Loading /check and reading the message is two round trips; a busy machine can need more than the 5 s default.
  await expect(page.getByRole("heading", { name: "Check what we understood" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Nursing Science, UNILAG")).toBeVisible();
  await page.getByRole("button", { name: "Check my course" }).click();
  await expect(page).toHaveURL(/\/r#/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fits");
});

test("step by step, a science candidate fits UI Medicine, and Change reopens the chosen step", async ({ page }) => {
  await page.goto("/check");
  await page.getByRole("button", { name: /Answer step by step/ }).click();

  await page.getByRole("combobox", { name: "Search course or institution" }).fill("Medicine");
  await page.getByRole("group", { name: "University of Ibadan" }).getByRole("option", { name: /Medicine and Surgery/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  const subjects = page.getByRole("toolbar", { name: "UTME subjects" });
  for (const s of ["Physics", "Chemistry", "Biology"]) await subjects.getByRole("button", { name: new RegExp(`^${s}`) }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  for (const s of ["English Language", "Mathematics", "Physics", "Chemistry", "Biology"]) {
    await page.getByRole("button", { name: `Grade for ${s}: not added` }).click();
    await page.getByRole("radiogroup", { name: `Grade for ${s}` }).getByRole("radio", { name: "B3", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0); // the grade sheet finishes closing before the next opens
  }
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Yes, I have a score").check();
  await page.getByLabel("Your UTME score").fill("250");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Check my course" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fits");
  const result = page.url();

  await page.getByRole("link", { name: /Change.*utme subjects/i }).click();
  await expect(page.getByRole("heading", { name: "Which UTME subjects will you write?" })).toBeVisible();
  await expect(subjects.getByRole("button", { name: /^Physics/ })).toHaveAttribute("aria-pressed", "true");

  await page.goBack();
  await expect(page).toHaveURL(result);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fits");
});

test("step by step still reaches a result when the connection drops after /check loads", async ({ page, context }) => {
  await page.goto("/check");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.getByRole("button", { name: /Answer step by step/ }).click();

  await page.getByRole("combobox", { name: "Search course or institution" }).fill("Medicine");
  await page.getByRole("group", { name: "University of Ibadan" }).getByRole("option", { name: /Medicine and Surgery/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  const subjects = page.getByRole("toolbar", { name: "UTME subjects" });
  for (const s of ["Physics", "Chemistry", "Biology"]) await subjects.getByRole("button", { name: new RegExp(`^${s}`) }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  for (const s of ["English Language", "Mathematics", "Physics", "Chemistry", "Biology"]) {
    await page.getByRole("button", { name: `Grade for ${s}: not added` }).click();
    await page.getByRole("radiogroup", { name: `Grade for ${s}` }).getByRole("radio", { name: "B3", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Yes, I have a score").check();
  await page.getByLabel("Your UTME score").fill("250");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Check my course" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fits");
});

test("alternatives are split into one tab per result, Show all lists a whole tab, and opening one shows its own result", async ({ page }) => {
  const fragment = encodeShare({ v: 1, dataVersion: loadDataset().dataVersion, profile: profile({ combo: SCIENCE, target: "ui-medicine-and-surgery", score: 250 }) });
  await page.goto(`/r#${fragment}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fits");

  const tabs = page.getByRole("tablist", { name: "Other courses by result" }).getByRole("tab");
  const alternatives = page.locator("#alt-list").getByRole("link");
  const count = async (tab: ReturnType<typeof tabs.nth>) => Number((await tab.textContent())?.match(/\d+/)?.[0]);

  // Each tab names its result and how many courses it holds, and shows at most six of them at first.
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  for (const tab of await tabs.all()) {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(alternatives).toHaveCount(Math.min(await count(tab), 6));
  }

  await tabs.first().click();
  const total = await count(tabs.first());
  expect(total).toBeGreaterThan(6);
  await page.getByRole("button", { name: `Show all ${total}` }).click();
  await expect(alternatives).toHaveCount(total);
  await expect(page.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");

  // The new page must show the course the card points to, not just a new URL.
  const card = alternatives.filter({ hasText: "Medicine and Surgery" }).first();
  const href = (await card.getAttribute("href")) ?? "";
  const target = decodeShare(href.slice(href.indexOf("#")))!.profile.target.programmeId;
  const school = loadDataset().institutions.find((i) => i.programmes.some((p) => p.id === target))!.shortName;
  await card.click();
  await expect(page.getByText(`Medicine and Surgery, ${school}`).first()).toBeVisible();
  // The new result starts again on its first tab, collapsed.
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(alternatives).toHaveCount(Math.min(await count(tabs.first()), 6));
});

test("a message naming two exams is held on the O'level step until the grades are split or said to be one sitting", async ({ page }) => {
  await page.goto("/check?mode=text");
  await page
    .getByLabel("Your results, in English or Pidgin")
    .fill("WAEC: English B2, Mathematics A1, Physics B3. NECO: Chemistry B2, Biology A1. UTME subjects: Physics, Chemistry, Biology. I scored 290 in UTME. I want to study Medicine at OAU.");
  await page.getByRole("button", { name: "Read my message" }).click();

  await expect(page.getByRole("heading", { name: "What are your O'level grades?" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("link", { name: /Move the second exam’s grades to a second sitting/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What are your O'level grades?" })).toBeVisible();

  // Held after a reload too: the draft keeps the hold.
  await page.reload();
  await expect(page.getByRole("button", { name: "They’re all from one sitting" })).toBeVisible();

  await page.getByRole("button", { name: "They’re all from one sitting" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Have you written UTME yet?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Check your answers" })).toBeVisible();
});
