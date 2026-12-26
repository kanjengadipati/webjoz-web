import { test, expect } from "../../fixtures/base";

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

test("ganti kategori di kartu konfirmasi memanggil refresh deskripsi", async ({ siteWizardPage }) => {
  const { page } = siteWizardPage;

  const refineRequests: any[] = [];
  await page.route("**/ai/public/process-business-description", async (route) => {
    const body = route.request().postDataJSON();
    refineRequests.push(body);
    await route.fulfill({
      status: 200,
      json: {
        status: "success",
        data: { refined_text: `Deskripsi baru untuk ${body.raw_text}`, type: "food_venue", sub_type: "Restoran" },
      },
    });
  });

  await siteWizardPage.goto();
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

  // Kartu konfirmasi tampil dengan deskripsi dari snapshot.
  await expect(page.locator("text=Kopi Senja menyajikan kopi").first()).toBeVisible({ timeout: 10000 });

  // Buka mode edit profil lalu ganti kategori lewat CustomSelect.
  await page.getByRole("button", { name: "Ubah profil" }).click();
  await page.locator('[role="combobox"], button:has-text("Kafe & Kedai Kopi")').first().click();
  await page.getByText("Restoran & Warung Makan").first().click();

  // Hint bisa menutupi tombol Simpan pada viewport test.
  await page.getByRole("button", { name: "Tutup hint" }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).first().click();

  await expect.poll(() => refineRequests.length, { timeout: 10000 }).toBeGreaterThan(0);
  expect(refineRequests.some((r) => String(r.raw_text).includes("Restoran & Warung Makan"))).toBe(true);
  await expect(page.locator("text=Deskripsi baru untuk").first()).toBeVisible({ timeout: 10000 });
});
