import { layer, mix, wipe } from "./motion.js";
import { line, move, px, beat, section, stage } from "./editorial.js";
import { isolate } from "./inspire-lab.js";

const paper =
  "0 25px 56px -23px #25180742,0 1px 3px #24180621,0 0 0 1px #211d1610";
function chapterHeading(node, amount) {
  node.style.transform = move(0, 42 * (1 - amount));
  node.style.clipPath = "inset(0 0 " + (1 - amount) * 102 + "% 0)";
}
async function areas(parent) {
  const panel = await section(
    parent,
    "#areas",
    1920,
    1140,
    isolate("#areas") +
      `
 .area-intro{position:static}
 #areas{padding-block:115px;border-bottom:0}
 `,
  );
  const { mount, get, doc } = panel;
  const rows = [...doc.querySelectorAll("#disciplines details")];
  const intro = get(".area-intro");
  const bottom = rows.at(-1).getBoundingClientRect().bottom;
  console.log("Film: category rows end at " + bottom);
  if (bottom >= 1140) throw Error("Check category viewport");
  mount.style.transformOrigin = "50% 50%";
  return (f) => {
    const arrive = beat(f, 809, 866);
    const shift = beat(f, 831, 952);
    const scroll = 1080 * (1 - arrive) + mix(33, -61, shift);
    mount.style.transform =
      move(0, scroll) + " scale(" + mix(1.038, 1, shift) + ")";
    const leave = beat(f, 901, 921);
    intro.style.transform = move(0, -26 * leave);
    intro.style.clipPath = "inset(" + leave * 100 + "% 0 0 -12px)";
    intro.style.opacity = 1 - leave;
    for (const [i, row] of rows.entries()) {
      const out = beat(f, 895 + 3 * i, 917 + 3 * i);
      const enter = beat(f, 817 + i * 4, 847 + i * 4);
      row.style.transform = move((1 - enter) * 52 + out * 64, 0);
      row.style.opacity = enter * (1 - out);
    }
  };
}

async function picks(parent) {
  const { mount, target, doc } = await section(
    parent,
    "#picks",
    1920,
    1080,
    isolate("#picks") +
      `
 #picks{padding-block:115px}
 html,body{background:transparent}
 `,
  );
  const cards = [...doc.querySelectorAll("#pick-grid button")];
  const heading = target.querySelector(".section-head");
  const bottom = cards.at(-1).getBoundingClientRect().bottom;
  if (bottom >= 1070) throw Error("Cropped editorial picks");
  console.log(
    "Film: picks " +
      cards.map((b) => b.dataset.open).join(", ") +
      " end at " +
      bottom,
  );
  mount.style.transformOrigin = "50% 50%";
  return (f) => {
    const settle = beat(f, 913, 996);
    const pull = beat(f, 992, 1064);
    const drift = beat(f, 1050, 1180);
    const release = beat(f, 1161, 1197);
    const size = mix(1 + 0.036 * settle, 0.403 + drift * 0.006, pull);
    const x = mix(0, 493 + 9 * drift, pull);
    const y = mix(-18, 239 - 7 * drift, pull);
    target.style.transform = move(0, settle * 68);
    mount.style.opacity = 1 - release;
    mount.style.transform =
      move(x, y) +
      " perspective(3400px) rotateY(" +
      -7 * pull +
      "deg) rotateZ(" +
      -6 * pull +
      "deg) scale(" +
      size +
      ")";
    mount.style.background = f < 931 ? "transparent" : "var(--bg)";
    mount.style.borderRadius = px(pull * 19);
    mount.style.boxShadow = pull > 0 ? paper : "none";
    chapterHeading(heading, beat(f, 902, 930));
    for (const [i, card] of cards.entries()) {
      const t = beat(f, 913 + 5 * i, 949 + 5 * i);
      card.style.transform = move(0, (1 - t) * 128);
      card.style.clipPath = "inset(0 0 " + 100 * (1 - t) + "% 0)";
      const img = card.querySelector("img");
      img.style.transform =
        "scale(" + (1 + 0.115 * (1 - t) + 0.058 * settle * (1 - pull)) + ")";
    }
  };
}

function endTitle(parent) {
  const copy = stage(parent);
  const title = [
    "Everything you",
    "need to create",
    "something",
    "exceptional.",
  ].map((text, i) =>
    line(copy, text, { x: 118, y: 323 + 107 * i, size: 111, align: "left" }),
  );
  const mark = layer(
    "div",
    {
      left: "124px",
      top: "774px",
      display: "flex",
      gap: "16px",
      alignItems: "center",
      fontSize: "58px",
      fontWeight: "710",
      lineHeight: "1.18",
      letterSpacing: "-.068em",
      color: "var(--ink)",
      overflow: "hidden",
    },
    copy,
  );
  const logo = layer(
    "img",
    { position: "relative", width: "83px", height: "71px" },
    mark,
  );
  logo.src = "/mark.svg";
  const name = layer("span", { position: "relative" }, mark);
  name.textContent = "DesignCore";
  return (f) => {
    const leave = beat(f, 1168, 1199);
    copy.style.opacity = 1 - leave;
    copy.style.transform = move(0, -16 * leave);
    title.forEach((show, i) => show(beat(f, 1020 + 5 * i, 1054 + i * 5)));
    wipe(logo, beat(f, 1053, 1085));
    name.style.transform = move(0, 82 * (1 - beat(f, 1061, 1091)));
  };
}

export async function discovery(parent) {
  const areaStage = stage(parent),
    titleStage = stage(parent),
    pickStage = stage(parent);
  const [area, select] = await Promise.all([
    areas(areaStage),
    picks(pickStage),
  ]);
  const wordmark = endTitle(titleStage);
  return (f) => {
    areaStage.style.display = f < 933 ? "block" : "none";
    pickStage.style.display = f >= 902 ? "block" : "none";
    titleStage.style.display = f >= 1020 ? "block" : "none";
    if (f < 933) area(f);
    if (f >= 902) select(f);
    if (f >= 1020) wordmark(f);
  };
}
