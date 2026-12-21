import "@fontsource-variable/geist";
import "../src/landing.css";
import { sculpture } from "../src/sculpture.ts";

export const mix = (a, b, t) => a + (b - a) * t;
export function ease(t) {
  t = Math.min(1, Math.max(0, t));
  return t * t * t * (10 + t * (6 * t - 15));
}

export function layer(tag, style = {}, parent = document.body) {
  const node = document.createElement(tag);
  Object.assign(node.style, { position: "absolute", ...style });
  parent.append(node);
  return node;
}

// Animate one typographic baseline through a fixed mask. Keep room for descenders.
export function title(text, x, y, size, weight = 600) {
  const mask = layer("div", {
    left: x + "px",
    top: y + "px",
    overflow: "hidden",
    whiteSpace: "nowrap",
    fontSize: size + "px",
    fontWeight: String(weight),
    lineHeight: "1.22",
    letterSpacing: "-.066em",
    paddingRight: ".09em",
    color: "var(--ink)",
  });
  const line = layer("div", { position: "relative" }, mask);
  line.textContent = text;
  return (progress) => {
    line.style.transform = "translateY(" + (1 - ease(progress)) * 105 + "%)";
  };
}

// A travelling edge matching the slant of the DesignCore mark.
export function wipe(element, progress) {
  const edge = mix(-34, 101, ease(progress));
  element.style.clipPath =
    "polygon(0 0," + (edge + 33) + "% 0," + edge + "% 100%,0 100%)";
}

export function turntable(side, parent = document.body) {
  const canvas = layer(
    "canvas",
    { width: side + "px", height: side + "px" },
    parent,
  );
  const scene = sculpture(canvas);
  if (!scene) throw Error("WebGL 2 is required for the original sculpture");
  scene.size(Math.round(side * devicePixelRatio));
  return ({ cx, cy, pitch = 0, yaw = 0, phase = 0, form = 0 }) => {
    canvas.style.left = cx - side / 2 + "px";
    canvas.style.top = cy - side / 2 + "px";
    scene.draw(pitch, yaw, phase, form);
  };
}

export async function productPage(
  path,
  readySelector,
  parent = document.body,
  style = {},
) {
  const frame = layer(
    "iframe",
    {
      border: "0",
      inset: "0",
      width: "100%",
      height: "100%",
      ...style,
    },
    parent,
  );
  await new Promise((resolve) => {
    frame.onload = resolve;
    frame.src = path;
  });
  const doc = frame.contentDocument;
  const deadline = performance.now() + 15000;
  while (!doc.querySelector(readySelector)) {
    if (performance.now() > deadline) throw Error("Product UI did not load");
    await new Promise(requestAnimationFrame);
  }
  await doc.fonts.ready;
  return frame;
}
