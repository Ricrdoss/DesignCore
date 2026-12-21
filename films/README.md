# DesignCore films

Film 01 runs for 900 frames at 60 fps. It shares the [site sculpture](../src/sculpture.ts), [brand mark](../public/mark.svg), [Geist type](../public/licenses/geist.txt) and [landing page](../index.html). The camera moves independently of the page until the sculpture matches the hero’s measured position. The stage reads both catalog counts from the live JSON files.

## Reproduce Film 01

Install the repository dependencies with `npm ci` on Node 24. Use Chrome with WebGL 2 and a local FFmpeg build with libx264 and libwebp. Set `FFMPEG_PATH` to the executable if it is outside your PATH. Run the following from the repository root.

```sh
node films/render.mjs introducing
node films/check.mjs
node films/preview.mjs
```

The renderer streams lossless 3840 × 2160 frames to two silent H.264 encoders. `master.mp4` uses 4:4:4 color. `readme.mp4` uses 4:2:0 and Lanczos downscaling to 1920 × 1080. The outputs stay in `.work/films/introducing/` until review. The check decodes both streams, verifies their dimensions and timing, compares motion across the loop boundary and reports repeated frames. Review the plays, cuts and typography visually before copying any file.

| Frames | Shot | Review |
| --- | --- | --- |
| 0–179 | Detail | Bevel highlights and gaps between sheets |
| 180–359 | Form | Pullback, rotational flick and settling |
| 360–539 | Idea | Three masked words and the clearance to the sculpture |
| 540–719 | Platform | Landing page alignment and both catalog counts |
| 720–899 | Brand | Wordmark, tagline and movement into the opening |

Set `FRAMES` to a comma-separated list such as `0,310,390,450,510,630,798,899` to capture stills instead. The optional `SCALE` sets the device pixel ratio for stills. Use 2 for final checks. Lower ratios skip shutter sampling.

## Publish the reviewed files

| Rendered file | Repository location |
| --- | --- |
| `readme.mp4` | `docs/films/introducing-designcore.mp4` |
| `loop.webp` | `docs/films/introducing-designcore.webp` |
| `poster.webp` | `docs/films/introducing-designcore-poster.webp` |

The README uses a looping WebP preview at 768 × 432 and 30 fps. Readers who prefer reduced motion get the still when the Markdown viewer supports that media query. Both link to the 1080p60 MP4. Keep the 4K master outside Git under `reports/films/`.

## Add a film

Define a scene module following [introducing.js](introducing.js). Export its frame count and an asynchronous `setup()` function returning a frame renderer. All motion should derive from the supplied frame index. Use [motion.js](motion.js) for timing, layers and live product views, and [studio.js](studio.js) for lighting, focus, camera and shutter sampling. The site build excludes film production files.
