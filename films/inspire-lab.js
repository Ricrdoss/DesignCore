import {
  beat,
  clamp,
  stage,
  px,
  move,
  pointer,
  section,
  line,
  cut,
} from "./editorial.js";
import { mix } from "./motion.js";

export const isolate = (selector) =>
  `#root > :not(main), main > :not(${selector}){display:none!important}`;

export async function ecosystem(parent) {
  const { mount, target, get } = await section(
    parent,
    ".shortlist",
    2560,
    206,
    isolate(".shortlist") +
      `
 .shortlist{height:206px;padding-inline:100px}
 #shortcuts{height:100%;overflow:hidden}
 #shortcuts button{font-size:45px;gap:16px}
 #shortcuts .initials{font-size:27px}
 `,
  );
  const buttons = [...target.querySelectorAll("button")];
  if (
    buttons.length !== 7 ||
    get("#shortcuts").scrollWidth > get("#shortcuts").clientWidth
  )
    throw Error("Check shortcut widths");
  console.log("Film: " + buttons.map((b) => b.dataset.open).join(", "));
  const top = line(parent, "Exceptional tools.", { y: 291, size: 166 });
  const bottom = line(parent, "One place.", { y: 775, size: 166 });
  return (f) => {
    const arrive = beat(f, 397, 455);
    const pan = beat(f, 435, 551);
    const settle = beat(f, 509, 585);
    const scale = mix(mix(0.68, 1, arrive), 0.75, settle);
    const span = 1920 - 2560 * scale;
    const x = span > 0 ? span * 0.5 : mix(0, span, pan);
    const fade = beat(f, 450, 476) - beat(f, 542, 575);
    const inset = (70 * fade) / scale,
      soft = (185 * fade) / scale;
    target.style.maskImage =
      "linear-gradient(to right,transparent " +
      px(-x + inset) +
      ",#000 " +
      px(-x + soft) +
      ",#000 " +
      px((1920 - x - soft * scale) / scale) +
      ",transparent " +
      px((1920 - x - inset * scale) / scale) +
      ")";
    const y = mix(1245, 540, arrive);
    mount.style.transform = move(x, y - 103 * scale) + " scale(" + scale + ")";
    const start = beat(f, 428, 464);
    top(start, 0, (1 - start) * 140);
    const second = beat(f, 454, 489);
    bottom(second, 0, (-1 + second) * 130);
    buttons.forEach((b, i) => {
      const n = beat(f, 411 + 10 * i, 443 + 10 * i);
      const mark = b.querySelector(".logo");
      b.style.transform = move(0, 112 * (1 - n));
      b.style.opacity = n;
      mark.style.transform =
        "translateY(" + px(12 * (1 - n)) + ") scale(" + (0.75 + 0.25 * n) + ")";
    });
  };
}

// Pause the site's actual Replay animations and capture only its tracer's
// animation-frame callback. Both can now be sampled at the same time.
async function runLab(doc, choice) {
  const win = doc.defaultView;
  const select = (s) => doc.querySelector(s);
  select('[data-ease="' + choice + '"]').click();
  // Replay must capture the preset committed by React on the preceding click.
  await new Promise(requestAnimationFrame);
  const saved = win.requestAnimationFrame;
  let tracer;
  const capture = (callback) => {
    tracer = callback;
    return 0;
  };
  const start = win.performance.now();
  const clock = win.performance.now;
  win.performance.now = () => start;
  win.requestAnimationFrame = capture;
  try {
    select("#replay").click();
  } finally {
    win.requestAnimationFrame = saved;
    win.performance.now = clock;
  }
  const animations = [...doc.querySelectorAll("#spines i")].map(
    (b) => b.getAnimations()[0],
  );
  if (!tracer || animations.length !== 25 || animations.some((a) => !a))
    throw Error("Motion Lab failed to start");
  for (const a of animations) a.pause();
  console.log(
    "Film: replay " +
      select("#ease-css").textContent +
      " / " +
      animations.length +
      " blades",
  );
  return (ms) => {
    for (const a of animations) a.currentTime = ms;
    win.requestAnimationFrame = capture;
    try {
      tracer(start + ms);
    } finally {
      win.requestAnimationFrame = saved;
    }
  };
}

export async function motionLab(parent) {
  const black = "#151513";
  const transition = stage(parent);
  const reveal = cut(transition, black);
  const room = stage(parent, { background: black, overflow: "hidden" });
  const heading = line(room, "Explore the art of motion.", {
    size: 102,
    y: 151,
    color: "#faf9f2",
  });
  const lab = await section(
    room,
    ".lab-playground",
    1460,
    827,
    isolate("#motion") +
      `
 html,body{background:${black}}
 #motion{display:block;padding:18px 78px 0}
 .lab-intro{display:none}
 .lab-choices,.lab-output{gap:26px}
 .lab-choices button{font-size:34px;padding-bottom:23px}
 .lab-output{padding:21px 0}
 .lab-output button{font-size:30px}
 .lab-output code{font-size:26px}
 .lab-output svg{width:26px;height:26px}
 `,
  );
  const { doc, mount, get } = lab;
  const button = get('[data-ease="2"]'),
    b = button.getBoundingClientRect();
  const bx = b.x + b.width * 0.63,
    by = b.y + b.height * 0.48;
  mount.style.background = black;
  const cursor = pointer(get("#motion"), true);
  const size = lab.target.getBoundingClientRect();
  console.log("Film: motion " + JSON.stringify(size));
  if (size.bottom > 827) throw Error("Motion controls clipped");
  const trace = get("#tracer");
  let sample, current;
  return async (f) => {
    const into = beat(f, 584, 626);
    const slide = beat(f, 639, 756);
    const exit = beat(f, 809, 866);
    reveal(clamp((f - 568) / 47));
    transition.style.opacity = f >= 617 ? 0 : 1;
    const alpha = beat(f, 597, 616);
    room.style.opacity = alpha;
    room.style.transform = move(0, -exit * 1080);
    heading(beat(f, 597, 629), 0);
    const scale = 0.94 + slide * 0.077;
    mount.style.transform =
      move(960 - 730 * scale, 254 + (1 - into) * 180 - 34 * slide) +
      " scale(" +
      scale +
      ")";
    const switchAt = 676;
    const next = f < switchAt ? 0 : 2;
    if (next !== current) {
      sample = await runLab(doc, next);
      current = next;
    }
    sample((Math.max(0, f - (current === 0 ? 594 : switchAt)) * 1000) / 60);
    if (f === 650 || f === 705 || f === 744)
      console.log(
        "Film: " +
          f +
          " " +
          trace.getAttribute("cx") +
          " " +
          trace.getAttribute("cy"),
      );
    const arrive = beat(f, 627, switchAt - 2),
      back = beat(f, 686, 733);
    const pointerX = mix(430, bx, arrive) + 228 * back;
    const pointerY =
      mix(300, by, arrive) - Math.sin(arrive * Math.PI) * 46 + 215 * back;
    cursor(
      pointerX,
      pointerY,
      beat(f, 627, 645) - beat(f, 688, 715),
      f - switchAt,
    );
    button.style.transform =
      "scale(" + (1 - 0.075 * (beat(f, 671, 676) - beat(f, 676, 684))) + ")";
  };
}
