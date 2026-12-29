import { test, expect } from "@playwright/test";
test("registration, profile, finance, recovery, certificate, and login persistence", async ({
  page,
}) => {
  const email = `athlete-${Date.now()}@example.test`;
  await page.goto("/");
  await page.getByRole("button", { name: "Find your potential" }).click();
  await page.getByLabel("Full name").fill("Meera Patil");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password ·").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Make it yours." }),
  ).toBeVisible();
  await page.getByLabel("Date of birth").fill("2005-03-12");
  await page.getByLabel("State / union territory").fill("Maharashtra");
  await page.getByRole("button", { name: "Save profile & consent" }).click();
  await expect(page.getByRole("status")).toContainText("saved");
  await page.getByRole("link", { name: "Financial hub" }).click();
  await page.getByRole("button", { name: "Add expense" }).click();
  await page.getByLabel("Expense title").fill("Travel to trials");
  await page.getByLabel("Amount (₹)").fill("1200");
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(
    page.getByRole("row").filter({ hasText: "Travel to trials" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Recovery", exact: true }).click();
  await page.getByRole("button", { name: "Log Injury / Medical Note" }).click();
  await page.getByLabel("Concern or injury").fill("Ankle recovery");
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(
    page.getByRole("heading", { name: "Ankle recovery" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Video lab" }).click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "certificate.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\ntest"),
    });
  await expect(
    page.getByRole("button", { name: "certificate.pdf", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Athlete passport" }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Competition / achievement").fill("School meet");
  await page.getByLabel("Result", { exact: true }).fill("First place");
  await page
    .getByLabel("Or select from locally stored documents")
    .selectOption({ label: "certificate.pdf" });
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(
    page.getByRole("link", { name: "View certificate" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Log in", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: /Let.s go, Meera/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Profile & privacy" }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("Meera Patil");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page
    .getByRole("button", { name: "Delete permanently", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: /A BILLION/ })).toBeVisible();
});
