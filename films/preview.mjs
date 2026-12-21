import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

const local =
  ".work/film-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe";
const encoder =
  process.env.FFMPEG_PATH || (existsSync(local) ? local : "ffmpeg");
const directory = process.argv[2] ?? ".work/films/introducing";
const frame = Number(process.argv[3] ?? 798);
const width = Number(process.argv[4] ?? 768);
const quality = Number(process.argv[5] ?? 68);
function preview(output, options) {
  const file = join(directory, output + ".webp");
  const result = spawnSync(
    encoder,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      join(directory, output === "poster" ? "master.mp4" : "readme.mp4"),
      ...options,
      file,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0)
    throw result.error ?? Error("Failed to encode " + file);
  console.log(file, statSync(file).size, "bytes");
}
const scale = (w) =>
  "scale=" +
  w +
  ":-2:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,format=yuv420p";
preview("poster", [
  "-vf",
  "select=eq(n\\," + frame + ")," + scale(1920),
  "-frames:v",
  "1",
  "-c:v",
  "libwebp",
  "-quality",
  "95",
]);
// Full frames avoid the residual type and shadow trails of delta compression.
preview("loop", [
  "-vf",
  "fps=30," + scale(width),
  "-c:v",
  "libwebp",
  "-loop",
  "0",
  "-quality",
  String(quality),
  "-compression_level",
  "4",
]);
