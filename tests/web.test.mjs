import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";

const data = (key) => JSON.parse(readFileSync("public/data/" + key + ".json"));
const rows = data("resources"),
  categories = data("categories");
test("production directory in Chrome", async (t) => {
  const server = await preview({
    build: { outDir: "site-public" },
    preview: { host: "127.0.0.1", port: 4267, open: false },
  });
  const url = server.resolvedUrls.local[0];
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome" });
    const p = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const errors = [];
    p.setDefaultTimeout(5800);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    const card = p.locator("article").first();
    const count = async () => Number(await p.locator("#count").innerText());
    const esc = () => p.keyboard.press("Escape");
    const key = (k) => p.keyboard.press(k);
    const loaded = async () => {
      await card.waitFor();
      await p.evaluate(() => document.fonts.ready);
    };
    async function checkA11y(page = p) {
      // Check the final text contrast once the filter transition finishes.
      await page.evaluate(() =>
        Promise.all(
          (document.querySelector("#collection")?.getAnimations() ?? []).map(
            (a) => a.finished.catch(() => {}),
          ),
        ),
      );
      await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const issues = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((r) => [
          r.id,
          r.nodes.slice(0, 2).map((n) => n.target),
        ]),
      );
      assert.deepEqual(issues, []);
    }
    await t.test(
      "all page shells are readable without JavaScript",
      async () => {
        const page = await browser.newPage({ javaScriptEnabled: false });
        page.setDefaultTimeout(5800);
        try {
          for (const [path, selector] of [
            ["", ".hero .explore"],
            ["directory/", "#directory-title"],
            ["privacy/", "#policy a[href^='mailto:']"],
            ["terms/", "#policy a[href='/licenses/designcore.txt']"],
            ["content-removal/", "#request[href^='mailto:']"],
            ["missing-page/", "form[action='/directory/']"],
          ]) {
            await page.goto(url + path);
            await page.locator(selector).first().waitFor();
            assert.ok(await page.locator("main h1").textContent(), path);
            if (path === "privacy/")
              assert.ok(await page.locator("#preferences").isHidden());
          }
        } finally {
          await page.close();
        }
      },
    );
    await t.test(
      "history, focus and favorites stay consistent across tabs",
      async () => {
        const context = await browser.newContext({ reducedMotion: "reduce" });
        context.setDefaultTimeout(5800);
        const first = await context.newPage();
        const other = await context.newPage();
        try {
          await first.goto(url + "directory/?q=gsap");
          await first.locator("article [data-save=gsap]").click();
          await other.goto(url + "directory/?category=favorites");
          await other.locator("article [data-save=gsap]").waitFor();
          await first.locator("nav [data-category=animation]").click();
          await first.locator("#content:focus").waitFor();
          await first.locator("#filters").click();
          await first.locator("#filter-panel[open]").waitFor();
          await first.goBack();
          await first.locator("[data-remove=query]").waitFor();
          assert.equal(await first.locator("dialog[open]").count(), 0);
          assert.equal(
            await first.locator("article h3").first().innerText(),
            "GSAP",
          );
          await first.goForward();
          await first
            .locator("nav [data-category=animation][aria-current=page]")
            .waitFor();
          await other.locator("article [data-save=gsap]").click();
          await other.locator("[data-reset]:focus").waitFor();
          await first.locator("header .badge").waitFor({ state: "hidden" });
          assert.equal(
            await first
              .locator("article [data-save=gsap]")
              .getAttribute("aria-pressed"),
            "false",
          );
        } finally {
          await context.close();
        }
      },
    );
    await t.test(
      "unknown deep links return 404 and search recovers",
      async () => {
        const missing = await browser.newPage({
          viewport: { width: 320, height: 720 },
        });
        try {
          const response = await missing.goto(url + "missing/old-link");
          assert.equal(response.status(), 404);
          assert.equal(
            await missing.locator("h1").textContent(),
            "Page not found.",
          );
          assert.ok(
            await missing.evaluate(
              () =>
                document.body.scrollWidth <= innerWidth &&
                document.images[1].naturalWidth > 0,
            ),
          );
          await missing.fill("input", "gsap");
          await missing.click("button");
          await missing.locator("article").first().waitFor();
          assert.equal(new URL(missing.url()).pathname, "/directory/");
          assert.equal(
            await missing.locator("article h3").first().innerText(),
            "GSAP",
          );
        } finally {
          await missing.close();
        }
      },
    );
    await t.test(
      "legal navigation, private drafts and local data controls",
      async () => {
        const page = await browser.newPage({
          viewport: { width: 320, height: 740 },
        });
        page.setDefaultTimeout(5800);
        try {
          await page.goto(url);
          await page
            .locator('.legal-links a[href="/content-removal/"]')
            .click();
          const draft = page.locator("#request");
          const generic = await draft.getAttribute("href");
          assert.equal(new URL(generic).pathname, "contact@ricrd.dev");
          await page.goto(url + "directory/?q=gsap");
          await page.locator('article .open[data-open="gsap"]').click();
          await page.locator("#detail .removal-link").click();
          await page.locator("#resource").waitFor();
          const mail = new URL(await draft.getAttribute("href"));
          assert.equal(mail.protocol, "mailto:");
          assert.equal(mail.pathname, new URL(generic).pathname);
          assert.match(mail.searchParams.get("body"), /GSAP \(gsap\)/);
          assert.ok(
            mail.searchParams
              .get("body")
              .includes(rows.find((r) => r.id === "gsap").website),
          );
          await checkA11y(page);
          await page.goto(
            url + "content-removal/#resource=unknown%26bcc%3Dtest",
          );
          await page.locator("#resource").waitFor({ state: "hidden" });
          assert.equal(await draft.getAttribute("href"), generic);
          await page.evaluate(() => {
            localStorage.setItem("dc.favorites", '["gsap"]');
            localStorage.setItem("dc.view", "list");
            localStorage.setItem("dc.theme", "dark");
            localStorage.setItem("unrelated", "keep");
          });
          for (const slug of ["terms", "privacy"]) {
            const path = "/" + slug + "/";
            await page.locator('.legal-links a[href="' + path + '"]').click();
            assert.equal(
              await page.locator('[aria-current="page"]').getAttribute("href"),
              path,
            );
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            );
            await checkA11y(page);
          }
          page.once("dialog", (dialog) => dialog.dismiss());
          await page.locator(".reset").click();
          assert.equal(
            await page.evaluate(() => localStorage.getItem("dc.view")),
            "list",
          );
          page.once("dialog", (dialog) => dialog.accept());
          await page.locator(".reset").click();
          assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), {
            unrelated: "keep",
          });
          assert.equal(
            await page.locator("html").getAttribute("data-theme"),
            "light",
          );
        } finally {
          await page.close();
        }
      },
    );
    await p.goto(url);
    await p.locator("#save-stack").waitFor();
    await p.locator("#stack-resources button").first().waitFor();
    await t.test(
      "separate home, stack favorites, motion controls and category links",
      async () => {
        assert.equal(await p.locator("#directory,article").count(), 0);
        assert.equal(
          await p.locator("#disciplines a").count(),
          categories.length,
        );
        assert.deepEqual(
          (
            await p
              .locator("#disciplines a")
              .evaluateAll((links) =>
                links.map((a) => new URL(a.href).searchParams.get("category")),
              )
          ).sort(),
          categories.map((c) => c.id).sort(),
        );
        await p.click('[data-stack-step="1"]');
        assert.equal(
          await p.locator("#stack-heading").innerText(),
          "Product dashboard",
        );
        await p.click("#save-stack");
        assert.equal(await p.locator("header .badge").innerText(), "4");
        await p.click("#save-stack");
        await loaded();
        assert.equal(new URL(p.url()).pathname, "/directory/");
        assert.equal(await count(), 4);
        assert.equal(await p.locator(".hero,#stacks").count(), 0);
        for (let i = 0; i < 4; i++)
          await p.locator("article .mark").first().click();
        await p.click("header .brand");
        await p.locator("#stack-resources button").first().click();
        assert.equal(await p.locator("#detail-title").innerText(), "Astro");
        await esc();
        await p.click('[data-ease="2"]');
        await p.click("#replay");
        await p.click("#copy-ease");
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          "cubic-bezier(0.34, 1.56, 0.64, 1)",
        );
        await p.locator("#pick-grid button").first().click();
        assert.equal(
          await p.locator("#detail-title").innerText(),
          "Paper Shaders",
        );
        await esc();
        await checkA11y();
      },
    );
    await t.test(
      "search, direct links and old directory bookmarks",
      async () => {
        await key("Control+k");
        await p.fill("#query", "spline");
        await key("Enter");
        await loaded();
        assert.equal(new URL(p.url()).pathname, "/directory/");
        assert.equal(new URL(p.url()).searchParams.get("q"), "spline");
        await p.goto(url + "#directory");
        await loaded();
        assert.equal(new URL(p.url()).pathname, "/directory/");
        await p.goto(url);
        await p.locator("#stack-resources button").first().waitFor();
      },
    );
    await t.test(
      "landing, artwork, category picker and discovery",
      async () => {
        await p.locator("#still").evaluate((img) => img.decode());
        assert.match(
          await p.locator("#inventory").textContent(),
          new RegExp(rows.length + " resources"),
        );
        await p.click('[data-step="1"]');
        assert.equal(
          await p.locator("#feature").getAttribute("data-category"),
          "animation",
        );
        await p.click('[data-step="-1"]');
        assert.equal(await p.locator("#form").getAttribute("data-form"), "0");
        await p.click("#surprise");
        assert.ok(await p.locator("#detail").isVisible());
        const suggestion = await p.locator("#detail-title").innerText();
        assert.ok(rows.some((r) => r.name === suggestion));
        await esc();
        await p.click("#topics");
        await p.click("#picker [data-category=backend]");
        await loaded();
        assert.equal(
          await count(),
          rows.filter((r) => r.categories.includes("backend")).length,
        );
        await p.click("nav [data-category=all]");
        await p.click("#filters");
        await p.selectOption("[name=category]", "animation");
        await p.click("[type=reset]");
        assert.equal(
          await p.locator("[name=subcategory] option[hidden]").count(),
          0,
        );
        await p.selectOption("[name=subcategory]", "UI frameworks");
        await p.click("#filter-panel .primary");
        assert.equal(
          await count(),
          rows.filter((r) => r.subcategory === "UI frameworks").length,
        );
        await p.click("[data-remove=subcategory]");
      },
    );
    await t.test("first page and local assets", async () => {
      assert.equal(await count(), rows.length);
      assert.equal(await p.locator("article").count(), 24);
      await p.locator("#more").click();
      assert.equal(await p.locator("article").count(), 48);
      assert.ok(
        await p.evaluate(() =>
          [...document.images].every((i) => !i.complete || i.naturalWidth > 0),
        ),
      );
      await p.locator("nav [data-category=all]").click();
      await checkA11y();
    });
    await t.test("all category counts, including secondary links", async () => {
      for (const c of categories) {
        const link = p.locator('nav [data-category="' + c.id + '"]');
        const expected = rows.filter((r) => r.categories.includes(c.id)).length;
        assert.equal(Number(await link.locator("small").innerText()), expected);
        await link.click();
        assert.equal(await count(), expected, c.id);
        assert.equal(await p.locator("#directory-title").innerText(), c.name);
      }
      await p.locator("nav [data-category=all]").click();
    });
    await t.test(
      "typo search, keyboard navigation, related resources, link and clipboard",
      async () => {
        await key("Control+k");
        await p.fill("#query", "framr");
        assert.match(await p.locator("#match-0").innerText(), /Framer/);
        await key("ArrowDown");
        await key("Enter");
        assert.equal(await p.locator("#detail-title").innerText(), "Framer");
        await esc();
        await key("Meta+k");
        await p.fill("#query", "gsap");
        await key("Enter");
        assert.equal(await card.locator("h3").innerText(), "GSAP");
        await card.click();
        const visit = p.locator("#detail .primary");
        assert.equal(await visit.getAttribute("href"), rows[0].website);
        assert.equal(await visit.getAttribute("target"), "_blank");
        await p.locator("[data-copy]").click();
        await p.getByText("URL copied").waitFor({ timeout: 2000 });
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          rows[0].website,
        );
        await p.locator("#detail [data-open=motion]").click();
        assert.equal(await p.locator("#detail-title").innerText(), "Motion");
        await checkA11y();
        await esc();
        await p.click("[data-remove=query]");
        assert.equal(await count(), rows.length);
      },
    );
    await t.test("filters, sorting and both views", async () => {
      await key("Control+k");
      await p.fill("#query", "react");
      await key("Enter");
      await p.click("#filters");
      await p.selectOption("[name=category]", "components");
      await p.click("#filter-panel .primary");
      assert.ok((await count()) > 0);
      assert.equal(new URL(p.url()).searchParams.get("category"), "components");
      assert.equal(new URL(p.url()).searchParams.get("q"), "react");
      for (const id of await p
        .locator("article .open")
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.open))) {
        assert.ok(
          rows.find((r) => r.id === id).categories.includes("components"),
        );
      }
      await p.locator("nav [data-category=all]").click();
      await p.click("#filters");
      await p.selectOption("[name=framework]", "React");
      await p.selectOption("[name=resourceType]", "Components");
      await p.selectOption("[name=pricing]", "free");
      await p.check("[name=openSource]");
      await p.click("#filter-panel .primary");
      assert.equal(
        await count(),
        rows.filter(
          (r) =>
            r.frameworks.includes("React") &&
            r.resourceType === "Components" &&
            r.pricing === "free" &&
            r.openSource,
        ).length,
      );
      await p.click("#filters");
      await p.click("[type=reset]");
      await p.click("#filter-panel .primary");
      assert.equal(await count(), rows.length);
      await p.selectOption("#sort", "alphabetical");
      assert.equal(
        await card.locator("h3").innerText(),
        rows
          .map((x) => x.name)
          .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))[0],
      );
      await p.selectOption("#sort", "recent");
      assert.equal(
        await card.locator("h3").innerText(),
        rows.toSorted((a, b) => a.added.localeCompare(b.added)).at(-1).name,
      );
      await p.click("[data-view=list]");
      assert.equal(await p.locator(".list article").count(), 24);
      await p.click("[data-view=grid]");
      await p.selectOption("#sort", "recommended");
    });
    await t.test("persisted local favorites and dark theme", async () => {
      await card.locator(".mark").click();
      await p.click("#theme");
      await p.reload();
      await loaded();
      assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
      await checkA11y();
      await p.click("header [data-category=favorites]");
      assert.equal(await count(), 1);
      await card.click();
      await p.click("#detail .mark");
      await esc();
      assert.equal(await count(), 0);
      await p.click("[data-reset]");
      await p.click("#theme");
    });
    await t.test(
      "each detail links to its own removal request and HTTPS destinations",
      async () => {
        while (await p.locator("#more").isVisible()) await p.click("#more");
        assert.equal(await p.locator("article").count(), rows.length);
        const values = [];
        // Wait for React to mount each dialog before inspecting its destinations.
        for (const button of await p.locator("article .open").all()) {
          await button.evaluate((b) => b.click());
          const entry = await p.locator("#detail[open]").evaluate((d) => {
            const value = [
              d.open,
              d.querySelector("h2").textContent,
              d.querySelector(".primary").getAttribute("href"),
              [
                ...new Set(
                  [...d.querySelectorAll("a")].map((a) =>
                    a.getAttribute("href"),
                  ),
                ),
              ].sort(),
            ];
            d.querySelector("[data-close]").click();
            return value;
          });
          values.push(entry);
        }
        for (const id of ["framer", "framer-gallery", "commons"]) {
          const r = rows.find((row) => row.id === id);
          const logo = p.locator(
            'article:has([data-open="' + id + '"]) .brand-source',
          );
          assert.equal(await logo.getAttribute("href"), r.website);
          assert.equal(await logo.locator("img").getAttribute("src"), r.logo);
        }
        assert.deepEqual(
          values,
          rows.map((r) => [
            true,
            r.name,
            r.website,
            [
              ...new Set(
                [
                  r.website,
                  r.documentation,
                  r.installation,
                  r.github,
                  "/content-removal/#resource=" + r.id,
                  ...r.additionalLinks.map((l) => l.url),
                ].filter(Boolean),
              ),
            ].sort(),
          ]),
        );
      },
    );
    await t.test("project guides and special search terms", async () => {
      await p.goto(url + "?q=constructor");
      await p.locator("[data-remove=query]").waitFor({ timeout: 2500 });
      assert.equal(
        await p.locator("[data-remove=query]").innerText(),
        "constructor",
      );
      for (const [kind, path] of [
        ["contribute", "/contributing.txt"],
        ["about", "/llms.txt"],
      ]) {
        await p.click("[data-info=" + kind + "]");
        const guide = await p.locator("#info a").getAttribute("href");
        assert.equal(guide, path);
        const response = await p.request.get(new URL(guide, url).href);
        assert.ok(response.ok());
        assert.match(await response.text(), /^# .*DesignCore/);
        await esc();
      }
    });
    await t.test(
      "mobile navigation, search, dialog reflow and reduced motion",
      async () => {
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.goto(url);
        await p.locator("#stack-resources button").first().waitFor();
        assert.equal(await p.locator("#form.ready").count(), 0);
        await p.click('[data-step="1"]');
        await p.locator("#still").evaluate((img) => img.decode());
        assert.match(
          await p.locator("#still").getAttribute("src"),
          /fold-1.webp/,
        );
        await p.click('[data-step="-1"]');
        for (const width of [1440, 1120, 1024, 768, 600, 390, 360, 320]) {
          await p.setViewportSize({ width, height: 800 });
          assert.equal(
            await p.evaluate(
              () => document.documentElement.scrollWidth > innerWidth,
            ),
            false,
            String(width),
          );
        }
        await p.click('[data-step="1"]');
        const mobileArtwork = await p
          .locator("#still")
          .evaluate(async (img) => {
            await img.decode();
            return img.currentSrc;
          });
        assert.match(mobileArtwork, /fold-1-small\.webp$/);
        await p.click("#menu");
        await p.click("nav [data-category=animation]");
        await loaded();
        assert.equal(
          await p.locator("#directory-title").innerText(),
          "Animation",
        );
        await p.click("#mobile-search");
        await p.fill("#query", "three.js");
        await p.click("#match-0");
        assert.equal(await p.locator("#detail-title").innerText(), "Three.js");
        assert.ok(
          await p
            .locator("#detail")
            .evaluate((e) => e.scrollWidth <= e.clientWidth),
        );
        await esc();
        await p.click("#filters");
        await checkA11y();
        await esc();
        await p.click("[data-view=list]");
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      },
    );
    await t.test(
      "all local previews, logos and cover variations decode",
      async () => {
        const paths = new Set(
          rows.flatMap((r) => [r.logo, r.previewImage]).filter(Boolean),
        );
        for (let i = 0; i < 3; i++) {
          paths.add("/fold-" + i + ".webp");
          paths.add("/fold-" + i + "-small.webp");
        }
        const broken = await p.evaluate(
          async (queue) => {
            const failures = [];
            async function decodeNext() {
              while (queue.length) {
                const image = new Image();
                image.src = queue.shift();
                try {
                  await image.decode();
                  if (!image.naturalWidth || !image.naturalHeight)
                    failures.push(image.src);
                } catch {
                  failures.push(image.src);
                }
              }
            }
            await Promise.all(Array.from({ length: 6 }, decodeNext));
            return failures;
          },
          [...paths],
        );
        assert.deepEqual(broken, []);
      },
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
});
