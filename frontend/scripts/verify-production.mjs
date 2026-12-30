// Explicit live check. Creates one disposable demo account, never sends mail.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const site = "https://one-nation-one-athelete.vercel.app";
const api = "https://one-nation-one-athelete.onrender.com/api";
const health = await fetch(api + "/health", {
  headers: { Origin: site },
  signal: AbortSignal.timeout(90000),
});
assert.equal(health.status, 200, "Render health and Vercel origin");
assert.equal(health.headers.get("access-control-allow-origin"), site);
const status = await health.json();
assert.equal(status.storage, "MongoDB Atlas");
assert.ok(status.ok);
console.log("Render and Atlas ready", status.revision);
const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: "reduce" });
page.setDefaultTimeout(45000);
let token, demoId, certificate;
const errors = [];
page.on("pageerror", (e) => errors.push(e.name));
async function call(path, method = "GET", body) {
  assert.ok(token && demoId?.startsWith("demo-"));
  const result = await fetch(api + path, {
    headers: { Authorization: "Bearer " + token, Origin: site },
    method,
    body,
    signal: AbortSignal.timeout(60000),
  });
  if (!result.ok)
    throw new Error(
      method + " " + path.split("?")[0] + " HTTP " + result.status,
    );
  return result.json();
}
try {
  await page.goto(site, { waitUntil: "domcontentloaded" });
  const response = page.waitForResponse(
    (r) => r.url() === api + "/auth/demo" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Explore demo", exact: true }).click();
  const { user } = await (await response).json();
  assert.ok(user.demo && user.id.startsWith("demo-"));
  token = user.token;
  demoId = user.id;
  await page.getByRole("heading", { name: /Let.s go, Aarav/ }).waitFor();
  console.log("Vercel sign-in and dashboard passed");
  const title = "Integration check " + randomUUID();
  await page.getByRole("button", { name: "Log a session" }).click();
  await page.getByLabel("Session title").fill(title);
  await page.getByLabel("Measured result").fill("11.9");
  await page.getByRole("button", { name: "Save record" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "Performance", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: title });
  await row.waitFor();
  await page.reload({ waitUntil: "domcontentloaded" });
  await row.waitFor();
  await row.getByRole("button", { name: "Edit record" }).click();
  await page.getByLabel("Measured result").fill("11.8");
  await page.getByRole("button", { name: "Save record" }).click();
  await row.getByText(/11\.8/).first().waitFor();
  assert.equal(
    (await call("/records/sessions")).find((r) => r.title === title)?.metric,
    11.8,
  );
  await row.getByRole("button", { name: "Delete record" }).click();
  await page
    .getByRole("button", { name: "Delete permanently", exact: true })
    .click();
  await row.waitFor({ state: "detached" });
  assert.ok(!(await call("/records/sessions")).some((r) => r.title === title));
  console.log("Atlas session CRUD and page reload passed");
  const { smtp } = await call("/training/digest-status");
  console.log("SMTP", smtp);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 100;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "black";
    ctx.fillText("Synthetic upload verification only", 10, 50);
    return c.toDataURL().split(",")[1];
  });
  const data = new FormData();
  data.append(
    "certificate",
    new Blob([Buffer.from(png, "base64")], { type: "image/png" }),
    "check.png",
  );
  certificate = await call("/records/certificates/upload", "POST", data);
  assert.ok(
    !certificate.isLocalFallback,
    "Certificate used local fallback instead of Cloudinary",
  );
  const asset = new URL(certificate.url);
  assert.equal(asset.origin, "https://res.cloudinary.com");
  const download = await fetch(asset, { signal: AbortSignal.timeout(20000) });
  assert.ok(
    download.ok && download.headers.get("content-type")?.startsWith("image/"),
  );
  assert.ok(
    Buffer.from(await download.arrayBuffer()).equals(
      Buffer.from(png, "base64"),
    ),
    "Cloudinary image mismatch",
  );
  console.log("Cloudinary upload and download passed");
  assert.equal(smtp, "authenticated");
  assert.deepEqual(errors, []);
} finally {
  try {
    if (certificate) {
      const result = await call(
        "/records/certificates?publicId=" +
          encodeURIComponent(certificate.publicId) +
          "&type=image",
        "DELETE",
      );
      if (!certificate.isLocalFallback)
        assert.equal(result.result, "ok", "Cloudinary cleanup failed");
      console.log("Test asset removed");
    }
  } finally {
    try {
      if (token) {
        await call("/account", "DELETE");
        const revoked = await fetch(api + "/me", {
          headers: { Authorization: "Bearer " + token },
        });
        assert.equal(revoked.status, 401);
        console.log("Test account removed and access revoked");
      }
    } finally {
      await browser.close();
    }
  }
}
