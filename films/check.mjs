import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, statSync } from "node:fs";
import assert from "node:assert/strict";
const encoder =
  process.env.FFMPEG_PATH ||
  (existsSync(
    ".work/film-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe",
  )
    ? ".work/film-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe"
    : "ffmpeg");
const prefix = process.argv[2] ?? ".work/films/introducing/";
const expected = Number(process.argv[3] ?? 900);
const width = 320,
  height = 180,
  bytes = width * height * 3;
function delta(a, b) {
  let dif = 0;
  for (let i = 0; i < bytes; i++) dif += Math.abs(a[i] - b[i]);
  return dif / bytes;
}
async function inspect(file, dimensions, copy) {
  const decode = spawn(
    encoder,
    [
      "-hide_banner",
      "-nostats",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-vf",
      "scale=320:180:flags=area",
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgb24",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  const result = once(decode, "close");
  let log = "",
    tail = Buffer.alloc(0);
  decode.stderr.on("data", (b) => (log += b.toString()));
  const frames = [],
    jumps = [],
    match = [];
  let orangeMin = bytes;
  for await (const chunk of decode.stdout) {
    const data = Buffer.concat([tail, chunk]);
    let offset = 0;
    for (; offset + bytes <= data.length; offset += bytes) {
      const frame = data.subarray(offset, offset + bytes);
      let orange = 0;
      for (let i = 0; i < bytes; i += 3)
        if (frame[i] > 130 && frame[i] - frame[i + 1] > 70 && frame[i + 2] < 95)
          orange++;
      orangeMin = Math.min(orangeMin, orange);
      if (prefix.includes("introducing") && orange < 300)
        throw Error("Sculpture missing at " + frames.length);
      if (copy) match.push(delta(frame, copy[frames.length]));
      if (frames.length)
        jumps.push({
          index: frames.length,
          delta: delta(frames.at(-1), frame),
        });
      frames.push(frame);
    }
    tail = data.subarray(offset);
  }
  const [code] = await result;
  assert.equal(code, 0, log.slice(-600));
  assert.equal(tail.length, 0);
  assert.equal(frames.length, expected);
  const info = log.split("Output #")[0];
  assert.ok(info.includes(dimensions) && info.includes("60 fps"), info);
  assert.ok(!info.includes("Audio:"), "Unexpected audio");
  const duration = info.match(/Duration: ([\d:.]+)/)?.[1];
  if (expected % 60 === 0)
    assert.equal(
      duration,
      new Date((expected * 1000) / 60).toISOString().slice(11, 22),
    );
  const seam = delta(frames.at(-1), frames[0]);
  const before = jumps.at(-1).delta,
    after = jumps[0].delta;
  console.log(
    file,
    statSync(file).size,
    "bytes",
    frames.length,
    dimensions,
    "60fps",
    duration,
  );
  console.log("Minimum orange coverage", orangeMin, "pixels");
  console.log(
    "Neighbor deltas before, across, after loop",
    [before, seam, after].map((t) => t.toFixed(3)),
  );
  console.log(
    "Strongest changes",
    jumps
      .toSorted((a, b) => b.delta - a.delta)
      .slice(0, 5)
      .map((x) => [x.index, +x.delta.toFixed(3)]),
  );
  console.log(
    "Repeated frame indices",
    jumps
      .filter((x) => x.delta === 0)
      .map((x) => x.index)
      .slice(0, 12),
  );
  if (copy)
    console.log(
      "Mean and max difference of delivery vs master at 320px",
      match.reduce((a, b) => a + b) / match.length,
      Math.max(...match),
    );
  return frames;
}
const master = await inspect(prefix + "master.mp4", "3840x2160");
await inspect(prefix + "readme.mp4", "1920x1080", master);
