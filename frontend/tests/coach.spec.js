import { expect, test } from "@playwright/test";

test("coach reviews a consenting athlete, verifies evidence and loses access after unlinking", async ({
  page,
  request,
}) => {
  const email = "coach-" + Date.now() + "@example.test";
  const password = "test-password";
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const coach = await page.request.post("/api/auth/register", {
    data: { email, name: "Coach Patil", password, role: "coach" },
  });
  expect(coach.ok()).toBeTruthy();
  const athlete = await request.post("/api/auth/demo");
  const id = (await athlete.json()).user.id;
  const profile = await (await request.get("/api/profile")).json();
  const link = await request.put("/api/profile", {
    data: {
      ...profile,
      coachId: email,
      sharePerformance: true,
      shareHealth: true,
    },
  });
  expect(link.ok()).toBeTruthy();
  const meet = await request.post("/api/records/achievements", {
    data: {
      title: "District final",
      date: "2026-02-01",
      level: "District",
      result: "Gold",
    },
  });
  expect(meet.ok()).toBeTruthy();
  await page.goto("/app/coach");
  await expect(
    page.getByRole("heading", { name: /Coach Dashboard/ }).first(),
  ).toBeVisible();
  await page.goto("/app/coach/athletes/" + id);
  await page.getByRole("button", { name: "Recovery & Health" }).click();
  await expect(page.getByText(/TRAINING READINESS INDICATOR/)).toBeVisible();
  await page
    .locator(".athlete-detail-tab-btn")
    .filter({ hasText: "Performance" })
    .click();
  const verify = page.getByRole("button", { name: "Verify District final" });
  await verify.click();
  await expect(verify).toHaveCount(0);
  const records = await (await request.get("/api/records/achievements")).json();
  expect(records.find((row) => row.title === "District final").verified).toBe(
    true,
  );
  expect(
    (
      await request.put("/api/profile", { data: { ...profile, coachId: "" } })
    ).ok(),
  ).toBeTruthy();
  expect((await page.request.get("/api/coach/athletes/" + id)).status()).toBe(
    403,
  );
  expect(errors).toEqual([]);
});

test("medical staff see shared injuries without access to performance", async ({
  page,
  request,
}) => {
  const email = "staff-" + Date.now() + "@example.test";
  const registered = await page.request.post("/api/auth/register", {
    data: { name: "Staff", email, password: "test-password", role: "medical" },
  });
  expect(registered.ok()).toBeTruthy();
  const athlete = await request.post("/api/auth/demo");
  const id = (await athlete.json()).user.id;
  const profile = await (await request.get("/api/profile")).json();
  const update = async (shareHealth) =>
    request.put("/api/profile", {
      data: { ...profile, coachId: email, sharePerformance: true, shareHealth },
    });
  expect((await update(true)).ok()).toBeTruthy();
  const injury = await request.post("/api/records/injuries", {
    data: {
      title: "Recovery test",
      date: "2026-02-02",
      stage: "Rest",
      cleared: false,
    },
  });
  expect(injury.ok()).toBeTruthy();
  await page.goto("/app/coach");
  await expect(page.getByText(/Recovery test/)).toBeVisible();
  expect(
    (
      await page.request.get("/api/coach/athletes/" + id + "/performance")
    ).status(),
  ).toBe(403);
  expect((await update(false)).ok()).toBeTruthy();
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    page.getByText(/No athletes are currently sharing/),
  ).toBeVisible();
});
