import { chromium } from "playwright-core";
import { preview } from "vite";

// Use a fresh browser context per sample. Instrumentation stays out of the site.
const server = await preview({
  build: { outDir: "site-public" },
  preview: { host: "127.0.0.1", port: 4289, open: false },
});
const url = server.resolvedUrls.local[0];
let browser;

async function sample(viewport) {
  const page = await browser.newPage({ viewport });
  try {
    page.setDefaultTimeout(7500);
    await page.goto(url);
    await page.addScriptTag({
      path: "node_modules/web-vitals/dist/web-vitals.iife.js",
    });
    await page.evaluate(() => {
      window.metrics = {};
      const record = ({ name, value }) => {
        window.metrics[name] = Number(value.toFixed(4));
      };
      for (const watch of [webVitals.onLCP, webVitals.onCLS, webVitals.onINP]) {
        watch(record, { reportAllChanges: true });
      }
    });
    await page.locator("#stack-resources button").first().waitFor();
    await page.locator("#still").evaluate((img) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    // Include the entrance animation and let the browser publish paint entries.
    await page.waitForTimeout(1400);
    await page.click('[data-stack-step="1"]');
    await page.locator("#stack-resources button").first().click();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await page.locator("#query").pressSequentially("gsap", { delay: 80 });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.locator("#detail-title").waitFor();
    await page.keyboard.press("Escape");
    await page.click(viewport.width <= 930 ? "#menu" : "#topics");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1000);
    const result = await page.evaluate(() => window.metrics);
    if (!["LCP", "CLS", "INP"].every((k) => Number.isFinite(result[k])))
      throw Error("Incomplete Web Vitals sample: " + JSON.stringify(result));
    return result;
  } finally {
    await page.close();
  }
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  console.log(
    "Local Chrome",
    browser.version(),
    "· unthrottled · LCP and INP in ms",
  );
  for (const viewport of [
    { width: 1440, height: 940 },
    { width: 390, height: 844 },
  ]) {
    const runs = [];
    for (let i = 0; i < 3; i++) runs.push(await sample(viewport));
    const median = Object.fromEntries(
      ["LCP", "CLS", "INP"].map((k) => [
        k,
        runs.map((row) => row[k]).sort((a, b) => a - b)[1],
      ]),
    );
    console.log(JSON.stringify({ viewport, runs, median }));
  }
} finally {
  await browser?.close();
  await server.close();
}
