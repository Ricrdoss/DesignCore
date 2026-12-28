import { layer, mix } from "./motion.js";
import { studio } from "./studio.js";
import { beat, stage, move, px, pointer, section } from "./editorial.js";

// Keep the common 'esign' on screen while the prefix changes from D to Web d.
// The subtitle and the website headline share a moving orange stop.
function matchTitle(host, heading, windowX, windowY) {
  const block = stage(host, {
    inset: "auto",
    transformOrigin: "0 0",
    width: "max-content",
    height: "auto",
    color: "var(--ink)",
    fontWeight: "590",
    letterSpacing: "-.055em",
    lineHeight: ".95",
    whiteSpace: "nowrap",
  });
  const part = (text, parent = block) => {
    const s = layer(
      "span",
      { top: "0", left: "0", width: "max-content" },
      parent,
    );
    s.textContent = text;
    return s;
  };
  const intro = part("D"),
    common = part("esign"),
    suffix = part("ed"),
    prefix = part("Web "),
    small = part("d");
  const old = part("to inspire"),
    next = part("resources"),
    dot = part(".");
  dot.style.color = "var(--signal)";
  const sample = part("");
  block.style.fontSize = "260px";
  sample.style.visibility = "hidden";
  const length = (text) => {
    sample.textContent = text;
    return sample.getBoundingClientRect().width / 260;
  };
  const D = length("Designed") - length("esigned"),
    des = length("Designed") - length("ed");
  const webD = length("Web design") - length("esign"),
    d = length("design") - length("esign");
  const before = length("to inspire.") - length("."),
    after = length("resources.") - length(".");
  const width = length("to inspire.");
  sample.remove();
  // Hidden lettering has the same letter spacing as the measured live heading.
  const rect = heading.getBoundingClientRect();
  const actual = parseFloat(
    heading.ownerDocument.defaultView.getComputedStyle(heading).fontSize,
  );
  function lift(node, x, y, value) {
    node.style.left = x + "em";
    node.style.top = y + "em";
    node.style.transform = "translateY(" + value * 116 + "%)";
    const top = Math.max(0, -value * 1.102),
      bottom = Math.max(0, value * 1.102);
    node.style.clipPath =
      "inset(" + (top - 0.045) + "em -.12em " + (bottom - 0.185) + "em -.09em)";
    node.style.opacity = String(1 - beat(Math.abs(value), 0.78, 1));
  }
  return (f, scale) => {
    if (f >= 188 || f < 1) {
      block.style.display = "none";
      heading.style.visibility = "visible";
      return;
    }
    heading.style.visibility = "hidden";
    block.style.display = "block";
    const travel = beat(f, 99, 188),
      zoom = mix(303, 285, beat(f, 4, 125));
    const size = mix(zoom, actual * scale, travel);
    const x = mix(
      960 - (width * zoom) / 2,
      windowX + rect.x * scale + 870 * (1 - scale),
      travel,
    );
    const y = mix(
      526 - zoom * 0.95,
      windowY + rect.y * scale + 477 * (1 - scale),
      travel,
    );
    block.style.left = px(x);
    block.style.top = px(y);
    block.style.fontSize = px(size);
    const close = beat(f, 109, 129),
      swap = beat(f, 118, 158);
    const reveal = beat(f, 4, 43);
    const shared = mix(D, webD, swap);
    lift(intro, shared - D, 0, 1 - reveal);
    intro.style.display = f < 138 ? "block" : "none";
    lift(small, shared - d, 0, 0);
    small.style.display = f < 138 ? "none" : "block";
    lift(common, shared, 0, 1 - reveal);
    lift(suffix, des, 0, 1 - reveal - close);
    lift(prefix, shared - webD, 0, beat(f, 130, 153) - 1);
    lift(old, 0, 0.95, 1 - beat(f, 13, 51));
    old.style.opacity = String(beat(f, 13, 25) - beat(f, 127, 138));
    old.style.transform += " translateX(" + -0.13 * beat(f, 122, 139) + "em)";
    lift(next, 0, 0.95, 1 - beat(f, 131, 157));
    // Finish the period's horizontal travel before the “s” passes its baseline.
    lift(dot, mix(before, after, beat(f, 124, 143)), 0.95, 1 - beat(f, 19, 53));
  };
}

export async function heroScreen(parent) {
  const W = 1740,
    H = 1015,
    X = 90;
  const home = await section(
    parent,
    ".hero",
    W,
    H,
    ".art picture,#form{display:none} .art canvas{opacity:1} .hero-end{position:relative}",
  );
  const { doc, get, mount } = home;
  const h = get(".hero").getBoundingClientRect().bottom;
  const Y = (1080 - h) / 2;
  Object.assign(mount.style, {
    left: px(X),
    top: px(Y),
    height: px(h),
    transformOrigin: "50% 50%",
    borderRadius: "16px",
  });
  home.frame.style.height = px(H);
  const art = get(".art"),
    box = art.getBoundingClientRect(),
    size = box.width;
  const draw = studio(art, size, size);
  const header = get(".header");
  const next = get('[data-step="1"]'),
    prev = get('[data-step="-1"]');
  const button = next.getBoundingClientRect();
  const bx = button.x + button.width * 0.49,
    by = button.y + button.height * 0.51;
  const cursor = pointer(doc.body);
  const intro = matchTitle(parent, get("#headline"), X, Y);
  const revealCopy = [
    get(".inventory"),
    get(".hero-copy p"),
    get(".hero-actions"),
    get(".hero-end"),
  ];
  const shadow =
    "0 25px 56px -23px #25180742,0 1px 3px #24180621,0 0 0 1px #211d1610";
  const titleBox = get("#headline").getBoundingClientRect();
  console.log("Film: hero " + JSON.stringify({ h, size, bx, by, titleBox }));
  // Follow the same vertical and horizontal pointer response and 95 ms
  // damping as animate() in the website, sampled at the 60 Hz film clock.
  const pointerPath = (f) => {
    const glide = beat(f, 223, 285),
      approach = beat(f, 275, 316),
      depart = beat(f, 334, 378);
    const x = mix(mix(1280, 1470, glide), bx, approach) - 182 * depart;
    const y =
      mix(mix(577, 353, glide), by, approach) -
      68 * Math.sin(approach * Math.PI) -
      35 * depart;
    return { x, y };
  };
  const press = 319;
  const lag = 1 - Math.exp(-1000 / (60 * 95));
  const poses = [];
  let pitch = 0,
    yaw = 0;
  for (let f = 0; f <= 485; f++) {
    const { x, y } = pointerPath(f);
    const active = beat(f, 204, 238) - beat(f, 355, 388);
    pitch += ((y / H - 0.5) * 0.38 * active - pitch) * lag;
    yaw += ((x / W - 0.55) * 0.46 * active - yaw) * lag;
    poses.push({ pitch, yaw });
  }
  function pose(f) {
    const last = f > 990;
    const shift = beat(f, 128, 220);
    const { pitch, yaw } = poses[Math.min(485, Math.max(0, Math.floor(f)))];
    const form = Number(get("#form").dataset.form);
    const style = last
      ? 0
      : form * (1 - Math.exp((-Math.max(0, f - press + 1) * 1000) / (60 * 95)));
    return {
      pitch: last ? -0.02 : pitch - 0.14 * (1 - shift),
      yaw: last
        ? 0.11 * Math.sin((f - 1050) * 0.014)
        : yaw + 0.52 * (1 - shift),
      phase: last ? 0.02 : (f - 236) * 0.00008,
      roll: 0,
      form: style,
      cx: size / 2,
      cy: size / 2,
      side: size,
      perspective: 0.074,
      focus: 1,
      aperture: 0,
    };
  }
  return async function camera(f) {
    const last = f >= 982,
      step = f >= press && !last ? 1 : 0;
    if (Number(get("#form").dataset.form) !== step) {
      (step === 1 ? next : prev).click();
      await new Promise(requestAnimationFrame);
    }
    if (Number(get("#form").dataset.form) !== step)
      throw Error("Hero feature did not advance");
    const q = beat(f, 103, 191);
    const drift = beat(f, 186, 371);
    const scroll = beat(f, 388, 458);
    const scale = mix(1.36, 0.956, q) + drift * 0.044;
    const tilt = beat(f, 188, 270) - beat(f, 270, 381);
    const lift = 75 * tilt;
    intro(f, scale);
    const strength = last ? 1 : beat(f, 154, 195);
    mount.style.boxShadow = strength ? shadow : "none";
    mount.style.borderRadius = px(16 * strength);
    mount.style.background = "var(--bg)";
    const alpha = beat(f, 145, 192);
    const elements = last ? 1 : alpha;
    header.style.opacity = elements;
    header.style.transform = move(0, -20 * (1 - elements));
    revealCopy.forEach((node, i) => {
      const n = last ? 1 : beat(f, 147 + 3 * i, 185 + 4 * i);
      node.style.opacity = n;
      node.style.transform = move(0, (1 - n) * 26);
    });
    art.style.opacity = last ? 1 : beat(f, 153, 191);
    art.style.transform =
      "translate(" + (1 - (last ? 1 : beat(f, 144, 195))) * 22 + "%,-50%)";
    const gone = beat(f, 1161, 1197);
    if (last) {
      const t = beat(f, 1002, 1077);
      const finalScale = 0.446 + 0.006 * beat(f, 1050, 1180);
      mount.style.transform =
        move(413 + 21 * t, -471 + 244 * t - 8 * beat(f, 1050, 1180)) +
        " perspective(3400px) rotateY(-7deg) rotateZ(-6deg) scale(" +
        finalScale +
        ")";
      mount.style.opacity = t * (1 - gone);
    } else {
      mount.style.transform =
        move(-8 * tilt, lift * 0.05 - scroll * 1150) +
        " perspective(3400px) rotateX(" +
        tilt * 0.85 +
        "deg) rotateY(" +
        -tilt * 3.1 +
        "deg) scale(" +
        (scale + scroll * 0.055) +
        ")";
      mount.style.opacity = f < 110 ? 0 : 1;
      if (f < 188)
        mount.style.boxShadow =
          "0 25px 56px -23px rgba(37,24,7," +
          strength * 0.26 +
          "),0 0 0 1px rgba(33,29,22," +
          strength * 0.13 +
          ")";
    }
    const hovering = last ? 0 : beat(f, 302, 312) - beat(f, 339, 353);
    next.style.background = hovering > 0.5 ? "var(--ink)" : "";
    next.style.color = hovering > 0.5 ? "var(--bg)" : "";
    next.style.transform =
      "scale(" + (1 - 0.13 * (beat(f, 313, 319) - beat(f, 319, 327))) + ")";
    const { x, y } = pointerPath(f);
    cursor(x, y, last ? 0 : beat(f, 222, 239) - beat(f, 352, 374), f - press);
    if (last || (f > 150 && f < 456))
      draw(
        f,
        pose,
        f >= 319 && f < 339 && devicePixelRatio >= 1.5 ? 7 : 1,
        0.45,
      );
  };
}
