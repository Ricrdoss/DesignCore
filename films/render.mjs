import { createServer } from "vite";
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const name = process.argv[2] ?? "calibration";
if (!/^[a-z0-9-]+$/.test(name) || !existsSync("films/" + name + ".js"))
  throw Error("Unknown film");
const local =
  ".work/film-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe";
const encoder =
  process.env.FFMPEG_PATH || (existsSync(local) ? resolve(local) : "ffmpeg");
const fps = 60;
const stills = process.env.FRAMES?.split(",").map(Number);
const scale = Number(process.env.SCALE ?? 2);
const start = Number(process.env.START_FRAME ?? 0);
const label = process.env.LABEL ?? "";
if (!/^[a-z0-9-]*$/.test(label)) throw Error("Invalid label");
const out = ".work/films/" + name;
mkdirSync(out, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5195, open: false },
  plugins: [
    {
      name: "film-stage",
      configureServer(vite) {
        vite.middlewares.use("/assets/__stage", (_req, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<!doctype html><meta charset="utf-8"><link rel="icon" href="/mark.svg"><style>body{margin:0;overflow:hidden;background:var(--bg)}</style><body id="film-stage"></body>',
          );
        });
      },
    },
  ],
});
let browser, ff;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--force-color-profile=srgb"],
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: scale,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().startsWith("Film:"))
      console.log(m.text());
  });
  page.on("pageerror", (error) => errors.push(error));
  const stage = await page.goto(
    server.resolvedUrls.local[0] + "assets/__stage",
  );
  if (
    stage.status() !== 200 ||
    !(await page.locator("body#film-stage:empty").count())
  )
    throw Error("Unexpected film background");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1080,
    deviceScaleFactor: scale,
    mobile: false,
  });
  const count = await page.evaluate(async (name) => {
    const scene = await import("/films/" + name + ".js");
    window.drawFilm = await scene.setup();
    await document.fonts.load('600 120px "Geist Variable"');
    await document.fonts.ready;
    return scene.frames;
  }, name);
  if (!Number.isInteger(count) || count <= 0)
    throw Error("Expected a positive frame count");
  const end = Number(process.env.END_FRAME ?? count);
  if (!stills && (scale !== 2 || start < 0 || start >= end || end > count))
    throw Error("Invalid export parameters");
  const encode = (quality, pix) => [
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    String(quality),
    "-pix_fmt",
    pix,
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-movflags",
    "+faststart",
  ];
  if (!stills)
    ff = spawn(
      encoder,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-c:v",
        "png",
        "-i",
        "pipe:0",
        "-vf",
        "scale=3840:2160:out_color_matrix=bt709:out_range=tv",
        ...encode(14, "yuv444p"),
        out + "/" + label + "master.mp4",
        "-vf",
        "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv",
        ...encode(19, "yuv420p"),
        out + "/" + label + "readme.mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
  const result = ff && once(ff, "close");
  ff?.stdin.on("error", (error) => errors.push(error));
  if (ff) await once(ff, "spawn");
  const sequence =
    stills ?? Array.from({ length: end - start }, (_, i) => start + i);
  const begin = performance.now();
  for (const frame of sequence) {
    await page.evaluate((t) => window.drawFilm(t), {
      frame,
      fps,
      time: frame / fps,
      progress: frame / count,
    });
    const bytes = Buffer.from(
      (
        await cdp.send("Page.captureScreenshot", {
          format: "png",
          optimizeForSpeed: true,
        })
      ).data,
      "base64",
    );
    if (errors.length) throw errors[0];
    if (
      bytes.readUInt32BE(16) !== 1920 * scale ||
      bytes.readUInt32BE(20) !== 1080 * scale
    )
      throw Error(
        "Capture resolution changed: " +
          bytes.readUInt32BE(16) +
          "x" +
          bytes.readUInt32BE(20),
      );
    if (stills) {
      writeFileSync(
        out + "/" + label + String(frame).padStart(4, "0") + ".png",
        bytes,
      );
      continue;
    }
    if (!ff.stdin.write(bytes)) await once(ff.stdin, "drain");
    if ((frame + 1) % 30 === 0)
      console.log(
        frame + 1,
        "/",
        end,
        ((performance.now() - begin) / 1000).toFixed(1) + "s",
      );
  }
  if (ff) {
    ff.stdin.end();
    const [code] = await result;
    if (code !== 0 || errors.length)
      throw errors[0] ?? Error("Encoder failed " + code);
  }
  console.log(out, sequence.length, "frames at", fps, "fps");
} finally {
  if (ff?.exitCode === null) ff.kill();
  await browser?.close();
  await server.close();
}
