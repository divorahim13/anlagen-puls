import { expect, test } from "@playwright/test";

test.describe("AnlagenPuls E2E Verification", () => {
  test("desktop telemetry cockpit switches architecture benchmark, triggers async job & thermal spike", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByText("AnlagenPuls")).toBeVisible();
    await expect(page.getByTestId("telemetry-canvas")).toBeVisible();
    await expect(page.getByTestId("arch-latency-readout")).toHaveText("16 ms");

    // Verify Legacy Flask/Plotly Dash comparison benchmark
    await page.getByTestId("arch-legacy-btn").click();
    await expect(page.getByTestId("arch-latency-readout")).toHaveText("2840 ms");
    await page.getByTestId("arch-modern-btn").click();

    // Verify async job queue POST /api/jobs completes cleanly
    await page.getByTestId("enqueue-job-btn").click();
    await expect(page.getByTestId("worker-job-COMPLETED").first()).toBeVisible();

    // Inject thermal anomaly spike and capture clean full desktop view
    await page.getByTestId("inject-spike-btn").click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);

    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/anlagenpuls_desktop_verified.png",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("mobile 390x844 has zero horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForTimeout(200);

    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/anlagenpuls_mobile_verified.png",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
