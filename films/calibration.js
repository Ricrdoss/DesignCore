import { layer, title, turntable, ease, mix } from "./motion.js";

// Technical check for type, color, shadow, motion and native WebGL detail.
export const frames = 24;
export async function setup() {
  const logo = layer("img", { left: "144px", top: "394px", width: "104px" });
  logo.src = "/mark.svg";
  await logo.decode();
  const word = title("DesignCore", 144, 478, 130, 650);
  const shadow = layer("div", {
    left: "1030px",
    top: "905px",
    width: "700px",
    height: "85px",
    background: "radial-gradient(ellipse,#351f1233,transparent 68%)",
    filter: "blur(13px)",
  });
  const draw = turntable(864);
  return ({ frame }) => {
    const t = ease(frame / (frames - 1));
    word(1);
    shadow.style.opacity = String(mix(0.8, 1, t));
    draw({
      cx: 1380,
      cy: 520,
      pitch: mix(-0.045, 0.02, t),
      yaw: mix(-0.09, 0.035, t),
      phase: mix(-0.03, 0.03, t),
    });
  };
}
