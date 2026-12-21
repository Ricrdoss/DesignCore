import { productPage, layer, ease, mix } from "./motion.js";
export const px = (n) => n + "px";
export const beat = (f, start, end) => ease((f - start) / (end - start));
export const clamp = (n) => Math.min(1, Math.max(0, n));
export const move = (x, y) => "translate3d(" + px(x) + "," + px(y) + ",0)";
export const show = (node, on) =>
  (node.style.visibility = on ? "visible" : "hidden");
export function stage(parent = document.body, style = {}) {
  return layer(
    "div",
    { inset: "0", width: "1920px", height: "1080px", ...style },
    parent,
  );
}

// Frame a section of the live page without copying its DOM, styles or handlers.
export async function section(parent, selector, width, height, css = "") {
  const mount = layer(
    "div",
    {
      left: "0",
      top: "0",
      width: px(width),
      height: px(height),
      overflow: "hidden",
      transformOrigin: "0 0",
      background: "var(--bg)",
    },
    parent,
  );
  const frame = await productPage("/", "#pick-grid button img", mount);
  const doc = frame.contentDocument;
  const get = (target) => doc.querySelector(target);
  const target = get(selector);
  if (!target) throw Error("Missing section " + selector);
  const style = doc.createElement("style");
  style.textContent =
    "html,body{overflow:hidden} *{animation:none!important;transition:none!important} " +
    css;
  doc.head.append(style);
  // Only film components that have their public images decoded.
  const images = Array.from(target.querySelectorAll("img"));
  for (const image of images) image.loading = "eager";
  await Promise.all(images.map((image) => image.decode()));
  await doc.fonts.ready;
  return { mount, frame, doc, get, target };
}

export function line(
  parent,
  text,
  {
    x = 960,
    y,
    size,
    weight = 590,
    spacing = -0.059,
    align = "center",
    color = "var(--ink)",
    leading = 1.28,
  },
) {
  const mask = layer(
    "div",
    {
      left: px(x),
      top: px(y - (leading * size) / 2),
      color,
      lineHeight: String(leading),
      fontSize: px(size),
      fontWeight: String(weight),
      letterSpacing: spacing + "em",
      whiteSpace: "nowrap",
      padding: "0 .09em",
      overflow: "hidden",
      transform: align === "center" ? "translateX(-50%)" : "translateX(-.09em)",
    },
    parent,
  );
  const inner = layer("div", { position: "relative" }, mask);
  const parts = text.split(".");
  parts.forEach((v, i) => {
    if (i) {
      const dot = document.createElement("span");
      dot.style.color = "var(--signal)";
      dot.textContent = ".";
      inner.append(dot);
    }
    inner.append(v);
  });
  return (enter, exit = 0, offset = 0) => {
    show(mask, enter > 0 && exit < 1);
    inner.style.transform =
      "translate3d(" +
      px(offset) +
      "," +
      (1 - enter - exit) * 102 +
      "%,0) skewY(" +
      (1 - enter + exit) * 1.6 +
      "deg)";
  };
}

// Pointer position is tied to actual DOM button bounds. The press scales at the tip.
export function pointer(parent, dark = false) {
  const ring = layer(
    "div",
    {
      left: "0",
      top: "0",
      width: "76px",
      height: "76px",
      borderRadius: "50%",
      border: "2px solid " + (dark ? "#ff855b" : "#fb490e"),
      boxSizing: "border-box",
      pointerEvents: "none",
      zIndex: "60",
    },
    parent,
  );
  const tip = layer(
    "div",
    {
      left: "0",
      top: "0",
      width: "37px",
      height: "44px",
      pointerEvents: "none",
      filter: "drop-shadow(0 3px 4px #0004)",
      zIndex: "61",
      transformOrigin: "0 0",
    },
    parent,
  );
  tip.innerHTML =
    '<svg viewBox="0 0 38 46" style="width:100%;height:100%"><path d="M3 2 L34 25 Q36 27 33 27 L21 28 L28 40 Q29 42 27 43 L23 45 Q21 46 20 44 L13.5 31 L5 40 Q2 43 2 39 L1 4 Q1 1 3 2Z" stroke-linejoin="round" stroke-width="2.2" stroke="' +
    (dark ? "#151513" : "#fff") +
    '" fill="' +
    (dark ? "#fff" : "#151513") +
    '"/></svg>';
  return (x, y, alpha, elapsed) => {
    const press = beat(elapsed, -6, 0) - beat(elapsed, 0, 9);
    tip.style.opacity = alpha;
    tip.style.transform =
      move(x - 2, y - 2) + " scale(" + (1 - press * 0.23) + ")";
    const spread = 1 - (1 - clamp(elapsed / 22)) ** 3;
    ring.style.opacity = elapsed < 0 ? 0 : alpha * (1 - spread) * 0.96;
    ring.style.transform =
      move(x - 38, y - 38) + " scale(" + mix(0.12, 1.35, spread) + ")";
  };
}

// Three blades with the angle of the DesignCore mark bridge two pages.
export function cut(parent, color) {
  const blades = ["#fba07b", "#fb490e", color].map((background) =>
    stage(parent, { background }),
  );
  return (value) => {
    blades.forEach((b, i) => {
      const x = -34 + 136 * ease((value - i * 0.059) / 0.882);
      b.style.clipPath =
        "polygon(0 0," + (x + 33) + "% 0," + x + "% 100%,0 100%)";
    });
  };
}
