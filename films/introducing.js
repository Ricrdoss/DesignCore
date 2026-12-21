import { studio } from "./studio.js";
import { layer, ease, mix, wipe, productPage } from "./motion.js";

export const frames = 900;
const ramp = (f, start, end) => ease((f - start) / (end - start));
const px = (n) => n + "px";

function caption(text, x, center, size, weight = 590) {
  const mask = layer("div", {
    left: px(x),
    top: px(center - size * 0.63),
    overflow: "hidden",
    whiteSpace: "nowrap",
    fontSize: px(size),
    lineHeight: "1.26",
    fontWeight: String(weight),
    letterSpacing: "-.066em",
    paddingRight: ".1em",
    color: "var(--ink)",
  });
  const line = layer("div", { position: "relative" }, mask);
  line.textContent = text.slice(0, -1);
  const stop = document.createElement("span");
  stop.style.color = "var(--signal)";
  stop.textContent = ".";
  line.append(stop);
  return (enter, exit) => {
    mask.style.visibility = enter <= 0 || exit >= 1 ? "hidden" : "visible";
    line.style.transform =
      "translateY(" +
      (1 - enter - exit) * 103 +
      "%) skewY(" +
      (1 - enter + exit) * 2.5 +
      "deg)";
  };
}

async function landing() {
  const screen = await productPage("/", "#inventory i");
  const doc = screen.contentDocument;
  screen.style.width = "1600px";
  screen.style.height = "932px";
  const style = doc.createElement("style");
  style.textContent =
    ".art{visibility:hidden!important} *{animation:none!important;transition:none!important}";
  doc.head.append(style);
  await doc.fonts.ready;
  const art = doc.querySelector(".art").getBoundingClientRect();
  const height = doc.querySelector(".hero").getBoundingClientRect().bottom;
  const data = await Promise.all(
    ["resources", "categories"].map(
      async (k) => (await (await fetch("/data/" + k + ".json")).json()).length,
    ),
  );
  if (
    !doc
      .querySelector("#inventory")
      .textContent.includes(data[0] + " resources") ||
    !doc
      .querySelector("#inventory")
      .textContent.includes(data[1] + " categories")
  )
    throw Error("Catalog mismatch");
  const x = 160,
    y = 36;
  const mount = layer("div", {
    left: px(x),
    top: px(y),
    width: "1600px",
    height: px(height),
    borderRadius: "16px",
    overflow: "hidden",
    boxShadow: "0 16px 42px -9px #24160427, 0 0 0 1px #211d1614",
  });
  // Reparenting an iframe reloads it. Keep the product and its shadow as siblings.
  mount.style.pointerEvents = "none";
  Object.assign(screen.style, {
    top: px(y),
    left: px(x),
    clipPath: "inset(0 0 " + px(932 - height) + " 0 round 16px)",
  });
  const hero = {
    cx: x + art.x + art.width / 2,
    cy: y + art.y + art.height / 2,
    side: art.width,
  };
  console.log("Film: " + JSON.stringify({ data, hero, height }));
  const stats = layer("div", {
    top: px((y + height + 1080) / 2 - 52),
    left: "0",
    width: "100%",
    height: "104px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "76px",
    color: "var(--ink)",
  });
  function stat(count, label) {
    const mask = layer(
      "div",
      { position: "relative", overflow: "hidden", paddingRight: "4px" },
      stats,
    );
    const inner = layer(
      "div",
      {
        position: "relative",
        fontSize: "41px",
        lineHeight: "1.35",
        letterSpacing: "-.044em",
        fontWeight: "470",
      },
      mask,
    );
    inner.innerHTML =
      '<span style="font-size:70px;font-weight:595;letter-spacing:-.062em">' +
      count +
      "</span> " +
      label +
      '<span style="color:var(--signal);font-weight:730">.</span>';
    return (progress) =>
      (inner.style.transform = "translateY(" + (1 - progress) * 102 + "%)");
  }
  const left = stat(data[0], "curated resources");
  const separator = layer(
    "div",
    {
      position: "relative",
      width: "2px",
      height: "55px",
      background: "#b2aea6",
    },
    stats,
  );
  const right = stat(data[1], "categories");
  const first = doc.querySelector("#headline > span:first-child > span"),
    second = doc.querySelector("#headline > span:last-child > span");
  return {
    hero,
    show(f) {
      const into = ramp(f, 532, 571),
        away = ramp(f, 697, 731);
      const amount = into - away;
      const shift = 75 * (1 - amount);
      for (const node of [screen, mount]) {
        node.style.visibility = amount <= 0 ? "hidden" : "visible";
        node.style.opacity = String(amount);
        node.style.transform = "translateY(" + px(shift) + ")";
      }
      first.style.transform =
        "translateY(" + (1 - ramp(f, 540, 569)) * 108 + "%)";
      second.style.transform =
        "translateY(" + (1 - ramp(f, 545, 574)) * 108 + "%)";
      stats.style.visibility = amount <= 0 ? "hidden" : "visible";
      left(ramp(f, 566, 591) - ramp(f, 688, 707));
      right(ramp(f, 576, 601) - ramp(f, 693, 712));
      separator.style.transform =
        "rotate(18deg) scaleY(" + (ramp(f, 573, 595) - ramp(f, 691, 710)) + ")";
    },
  };
}

function brand() {
  const group = layer("div", { left: "133px", top: "378px", width: "850px" });
  const head = layer(
    "div",
    {
      position: "relative",
      display: "flex",
      gap: "22px",
      alignItems: "center",
      fontSize: "119px",
      lineHeight: "1.16",
      letterSpacing: "-.068em",
      fontWeight: "710",
      overflow: "hidden",
      color: "var(--ink)",
    },
    group,
  );
  const symbol = layer(
    "img",
    { position: "relative", width: "162px", height: "138px" },
    head,
  );
  symbol.src = "/mark.svg";
  const word = layer("span", { position: "relative" }, head);
  word.textContent = "DesignCore";
  const lines = [
    "The curated resource library",
    "for exceptional web design.",
  ].map((s, i) => {
    const mask = layer(
      "div",
      {
        position: "relative",
        marginLeft: "5px",
        marginTop: i ? "0" : "34px",
        overflow: "hidden",
      },
      group,
    );
    const inner = layer(
      "div",
      {
        position: "relative",
        fontSize: "50px",
        fontWeight: "440",
        letterSpacing: "-.043em",
        color: "var(--sub)",
        lineHeight: "1.23",
      },
      mask,
    );
    inner.textContent = s;
    return inner;
  });
  return (f) => {
    group.style.visibility = f <= 714 || f >= 867 ? "hidden" : "visible";
    wipe(symbol, ramp(f, 714, 743));
    word.style.transform = "translateY(" + (1 - ramp(f, 720, 750)) * 106 + "%)";
    lines.forEach(
      (l, i) =>
        (l.style.transform =
          "translateY(" + (1 - ramp(f, 725 + 5 * i, 749 + 5 * i)) * 105 + "%)"),
    );
    group.style.opacity = String(1 - ramp(f, 841, 861));
    group.style.transform = "translateX(" + px(-110 * ramp(f, 840, 870)) + ")";
  };
}

function track(f, hero) {
  // Wrap the dolly at the exact same camera position and velocity.
  if (f > 840) f -= 900;
  const macroTime = (f + 30) / 245;
  const pull = ramp(f, 160, 301);
  const close = 1 - pull;
  const push = ramp(f, -58, 0);
  const macro = f < 0 ? push : close;
  const centerToRight = ramp(f, 330, 378);
  const enter = ramp(f, 517, 575),
    exit = ramp(f, 696, 754);
  const flick = ramp(f, 264, 302) - 0.105 * ramp(f, 296, 336);
  const design = ramp(f, 344, 394),
    development = ramp(f, 400, 443),
    discovery = ramp(f, 461, 505);
  let pitch =
    mix(-0.11, 0.16, macroTime) * close -
    0.29 * flick +
    0.095 * design +
    0.53 * development -
    0.46 * discovery;
  let yaw =
    (-0.24 + 0.32 * macroTime) * close +
    0.98 * flick -
    0.81 * design -
    0.58 * development +
    0.86 * discovery;
  let roll =
    -0.1 * close -
    0.74 * flick +
    0.56 * design +
    0.36 * development -
    0.55 * discovery;
  let form =
    0.15 * flick + 0.13 * design + 0.61 * development + 0.55 * discovery;
  let phase =
    (-0.04 + 0.095 * macroTime) * close +
    0.062 * flick +
    0.033 * design +
    0.06 * development +
    0.048 * discovery;
  let side = mix(910, 800, centerToRight) + 25 * development - 35 * discovery;
  let cx = mix(960, 1442, centerToRight);
  let cy = mix(518, 522, centerToRight);
  const platform = enter - exit;
  const still = (f - 600) * 0.00031;
  if (f < 0) {
    const drift = (f + 900 - 740) * 0.00088;
    pitch = mix(0.05 - drift * 0.42, pitch, push);
    yaw = mix(-0.065 + drift, yaw, push);
    roll = mix(0.04, roll, push);
    form = 0;
    phase = mix(0.03 + drift * 0.14, phase, push);
    cx = mix(1425, 960, push);
    cy = mix(518, 518, push);
    side = 848;
  } else {
    const drift = (f - 740) * 0.00088;
    pitch =
      mix(pitch, 0.012 - still * 0.4, enter) +
      (0.05 - drift * 0.42 - (0.012 - still * 0.4)) * exit;
    yaw = mix(yaw, still, enter) + (-0.065 + drift - still) * exit;
    roll = roll * (1 - enter) + 0.04 * exit;
    phase = phase * (1 - enter) + (0.03 + drift * 0.14) * exit;
    form *= 1 - enter;
    side = mix(side, hero.side, enter) + (848 - hero.side) * exit;
    cx = mix(cx, hero.cx, enter) + (1425 - hero.cx) * exit;
    cy = mix(cy, hero.cy, enter) + (518 - hero.cy) * exit;
  }
  const full = side;
  side *= Math.pow((6350 - 780 * macroTime) / side, macro);
  cx += side * macro * (0.235 - 0.27 * macroTime);
  cy += side * macro * (0.18 + 0.09 * macroTime);
  return {
    cx,
    cy,
    side,
    yaw,
    pitch,
    roll,
    form,
    phase,
    perspective: 0.074 + 0.044 * macro,
    focus: 1.04,
    aperture: 1.4 * macro,
    full,
    macro,
    platform,
  };
}

export async function setup() {
  const page = await landing();
  const floor = layer("div", {
    background: "radial-gradient(closest-side,#2414062d,transparent 99%)",
    filter: "blur(13px)",
    transform: "translate(-50%,-50%)",
  });
  const draw = studio();
  const words = [
    ["Design.", 258],
    ["Development.", 147],
    ["Discovery.", 202],
  ].map(([text, size]) => caption(text, 105, 528, size));
  const lockup = brand();
  const pose = (f) => track(f, page.hero);
  return ({ frame: f }) => {
    const p = pose(f);
    page.show(f);
    Object.assign(floor.style, {
      left: px(p.cx),
      top: px(p.cy + p.full * 0.459),
      width: px(0.73 * p.full),
      height: px(p.full * 0.102),
      opacity: String(1 - ramp(p.macro, 0, 0.23)),
    });
    const fast = (f > 194 && f < 310) || f > 848;
    const orbit = (f > 330 && f < 575) || (f > 695 && f < 756);
    const samples = fast ? 13 : orbit ? 7 : p.macro > 0.1 ? 5 : 1;
    draw(f, pose, devicePixelRatio < 1.5 ? 1 : samples, fast ? 0.33 : 0.28);
    words.forEach((show, i) =>
      show(
        ramp(f, 354 + 60 * i, 377 + 60 * i),
        ramp(f, 403 + 60 * i, 419 + 60 * i),
      ),
    );
    lockup(f);
  };
}
