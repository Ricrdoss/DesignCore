import { stage } from "./editorial.js";
import { heroScreen } from "./inspire-hero.js";
import { ecosystem, motionLab } from "./inspire-lab.js";
import { discovery } from "./inspire-discovery.js";
export const frames = 1200;
export async function setup() {
  const top = stage(),
    bar = stage(),
    lab = stage(),
    browse = stage();
  const [hero, tools, play, explore] = await Promise.all([
    heroScreen(top),
    ecosystem(bar),
    motionLab(lab),
    discovery(browse),
  ]);
  return async ({ frame: f }) => {
    top.style.display = f < 458 || f > 995 ? "block" : "none";
    bar.style.display = f >= 394 && f < 615 ? "block" : "none";
    lab.style.opacity = f >= 568 && f < 866 ? 1 : 0;
    browse.style.display = f > 809 ? "block" : "none";
    if (f < 458 || f > 995) await hero(f);
    if (f >= 394 && f < 615) tools(f);
    if (f >= 568 && f < 866) await play(f);
    if (f > 809) explore(f);
  };
}
