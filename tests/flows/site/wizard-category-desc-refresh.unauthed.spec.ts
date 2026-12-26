import { test, expect } from "../../fixtures/base";
import type { Page, Route } from "@playwright/test";

const KEY = "webjoz_wizard_resume_v1";

// descriptionSource="user" merepresentasikan alur umum: user mengetik deskripsi
// di chat, AI memolesnya (refined_text), lalu kartu konfirmasi tampil.
const snapshot = {
  version: 1,
  savedAt: Date.now(),
  chat: {
    chatStage: "description",
    messages: [
      { id: "ai-init", sender: "ai", text: "Halo! Siapa nama bisnis Anda?" },
      { id: "u1", sender: "user", text: "Kopi Senja" },
      { id: "ai-ack", sender: "ai", text: "Baik! Kopi Senja ya." },
      { id: "widget-inference-confirm-test", sender: "ai", text: "", widget: "inference-confirm-card" },
    ],
    businessName: "Kopi Senja",
    businessType: "Kuliner",
    businessSubType: "Kafe",
    industryId: "food.cafe",
    description: "Kopi Senja menyajikan kopi dan kudapan di suasana hangat.",
    descriptionSource: "user",
    whatsapp: "",
    serviceArea: "Bandung",
    mood: "",
    siteLanguage: "id",
    awaitingNameConfirm: false,
    inferenceResult: null,
    typeWasInferred: false,
  },
  preview: null,
};

async function seedAndResume(page: Page) {
  await page.evaluate(
    ([k, s]: [string, string]) => localStorage.setItem(k, s),
    [KEY, JSON.stringify(snapshot)] as [string, string]
  );
  await page.reload();
  await page.waitForFunction(
    () => document.body.innerText.includes("Lanjutkan") || document.body.innerText.includes("Continue"),
    { timeout: 15000 }
  );
  await page.getByRole("button", { name: "Lanjutkan", exact: true }).click();
  await expect(page.locator("text=Kopi Senja menyajikan kopi").first()).toBeVisible({ timeout: 10000 });
}

async function changeCategoryAndSave(page: Page, fromLabel: string, toLabel: string) {
  await page.getByRole("button", { name: "Ubah profil" }).click();
  await page.locator(`[role="combobox"], button:has-text("${fromLabel}")`).first().click();
  await page.getByText(toLabel).first().click();
  // Hint bisa menutupi tombol Simpan pada viewport test.
  await page.getByRole("button", { name: "Tutup hint" }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).first().click();
}

async function mockDescribe(page: Page, requests: any[], withVariants: boolean) {
  await page.route("**/ai/public/process-business-description", async (route: Route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    const idText = `Deskripsi baru untuk ${body.raw_text}`;
    await route.fulfill({
      status: 200,
      json: {
        status: "success",
        data: {
          ...(withVariants ? { refined_texts: { id: idText, en: `New description for ${body.raw_text}` } } : {}),
          refined_text: idText,
          type: "food_venue",
          sub_type: "Restoran",
        },
      },
    });
  });
}

test("ganti kategori di kartu konfirmasi memanggil refresh deskripsi", async ({ siteWizardPage }) => {
  const { page } = siteWizardPage;
  const refineRequests: any[] = [];
  await mockDescribe(page, refineRequests, false);

  await siteWizardPage.goto();
  await seedAndResume(page);
  await changeCategoryAndSave(page, "Kafe & Kedai Kopi", "Restoran & Warung Makan");

  await expect.poll(() => refineRequests.length, { timeout: 10000 }).toBeGreaterThan(0);
  expect(refineRequests.some((r) => String(r.raw_text).includes("Restoran & Warung Makan"))).toBe(true);
  await expect(page.locator("text=Deskripsi baru untuk").first()).toBeVisible({ timeout: 10000 });
});

test("cache deskripsi AI tersimpan di snapshot dan dipakai ulang setelah resume", async ({ siteWizardPage }) => {
  const { page } = siteWizardPage;
  const refineRequests: any[] = [];
  await mockDescribe(page, refineRequests, true);

  await siteWizardPage.goto();
  await seedAndResume(page);
  await changeCategoryAndSave(page, "Kafe & Kedai Kopi", "Restoran & Warung Makan");
  await expect(page.locator("text=Deskripsi baru untuk Kopi Senja (Restoran & Warung Makan)").first())
    .toBeVisible({ timeout: 10000 });

  // Autosave debounced 600ms menyimpan categoryCache ke localStorage.
  await expect.poll(async () => {
    const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
    return Object.keys(JSON.parse(raw || "{}")?.chat?.categoryCache || {}).length;
  }, { timeout: 10000 }).toBe(1);

  // Reload + resume: cache harus pulih dan kategori yang sama tak memanggil AI lagi.
  await page.reload();
  await page.getByRole("button", { name: "Lanjutkan", exact: true }).click();
  await expect(page.locator("text=Deskripsi baru untuk Kopi Senja (Restoran & Warung Makan)").first())
    .toBeVisible({ timeout: 10000 });

  const countBefore = refineRequests.length;
  await changeCategoryAndSave(page, "Restoran & Warung Makan", "Kuliner Tradisional & Nusantara");
  await expect.poll(() => refineRequests.length, { timeout: 10000 }).toBe(countBefore + 1);

  await changeCategoryAndSave(page, "Kuliner Tradisional & Nusantara", "Restoran & Warung Makan");
  await expect(page.locator("text=Deskripsi baru untuk Kopi Senja (Restoran & Warung Makan)").first())
    .toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(500);
  expect(refineRequests.length).toBe(countBefore + 1);
});
