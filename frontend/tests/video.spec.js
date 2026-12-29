import { test, expect } from "@playwright/test";
test("actual pose inference measures a short uploaded clip", async ({
  page,
}) => {
  test.setTimeout(90000);
  page.on("requestfailed", (r) =>
    console.log(r.url().split("?")[0], r.failure()),
  );
  page.on("pageerror", (err) => console.log(err.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo", exact: true }).click();
  await expect(page.locator("main h1")).toBeVisible();
  await page.getByRole("link", { name: "Video lab" }).click();
  await expect(page.locator("main h1")).toHaveText(
    "VideoLab Pose & Movement Analyzer.",
  );
  await page.addScriptTag({
    path: "node_modules/fix-webm-duration/fix-webm-duration.js",
  });
  const result = await page.evaluate(async () => {
    const fix = window.ysFixWebmDuration;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d"),
      img = new Image();
    img.src = "/30Frames/ezgif-frame-150.jpg";
    await img.decode();
    const stream = canvas.captureStream(12),
      recorder = new MediaRecorder(stream, { mimeType: "video/webm" }),
      parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const stopped = new Promise((r) => (recorder.onstop = r));
    recorder.start();
    for (let i = 0; i < 24; i++) {
      ctx.drawImage(img, 0, 0, 640, 360);
      await new Promise((r) => setTimeout(r, 85));
    }
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    const blob = await fix(new Blob(parts, { type: "video/webm" }), 2040, {
        logger: false,
      }),
      form = new FormData();
    form.append("file", blob, "pose-test.webm");
    return (await fetch("/api/files", { method: "POST", body: form })).ok;
  });
  expect(result).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "pose-test.webm", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "pose-test.webm", exact: true })
    .click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((v) => Number.isFinite(v.duration) && v.duration > 0),
    )
    .toBe(true);
  await expect(
    page.getByLabel("Request Coach Technique Review"),
  ).not.toBeChecked();
  await page
    .getByRole("button", { name: "Run Multi-Joint Movement Analysis" })
    .click();
  await expect(page.getByText("LANDMARK COVERAGE & CONFIDENCE")).toBeVisible({
    timeout: 60000,
  });
  await page.screenshot({ path: "artifacts/video-analysis.png" });
});
