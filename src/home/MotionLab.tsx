import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../icons.js";

const EASE_PRESETS = [
  { label: "Smooth", points: [0.65, 0, 0.35, 1] },
  { label: "Snappy", points: [0.16, 1, 0.3, 1] },
  { label: "Overshoot", points: [0.34, 1.56, 0.64, 1] },
  { label: "Linear", points: [0, 0, 1, 1] },
] as const;

const SPINE_COUNT = 25;
const SPINE_INDICES = Array.from({ length: SPINE_COUNT }, (_, index) => index);
const MOTION_DURATION_MS = 1000;
const SPINE_STAGGER_MS = 22;
const SOLVER_ITERATIONS = 14;
const INTERSECTION_THRESHOLD = 0.35;

function cubicBezierValue(t: number, a: number, b: number) {
  return 3 * t * (1 - t) * ((1 - t) * a + t * b) + t ** 3;
}

export function MotionLab() {
  const [easeIndex, setEaseIndex] = useState(0);
  const [status, setStatus] = useState("");
  const easeIndexRef = useRef(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const tracerRef = useRef<SVGCircleElement>(null);
  const spinesRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLElement>(null);
  const frameRef = useRef(0);
  const animationsRef = useRef<Animation[]>([]);

  const preset = EASE_PRESETS[easeIndex] ?? EASE_PRESETS[0];
  const [x1, y1, x2, y2] = preset.points;
  const curvePath = `M10 172 C${10 + x1 * 180} ${172 - y1 * 144} ${10 + x2 * 180} ${172 - y2 * 144} 190 28`;
  const easeCss = `cubic-bezier(${preset.points.join(", ")})`;

  const stop = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    for (const animation of animationsRef.current) {
      animation.cancel();
    }
    animationsRef.current = [];
    tracerRef.current?.setAttribute("cx", "190");
    tracerRef.current?.setAttribute("cy", "28");
  }, []);

  const play = useCallback(
    (index: number) => {
      stop();
      const targetPreset = EASE_PRESETS[index] ?? EASE_PRESETS[0];
      const [px1, py1, px2, py2] = targetPreset.points;
      const easing = `cubic-bezier(${targetPreset.points.join(", ")})`;
      const blades = spinesRef.current?.querySelectorAll<HTMLElement>("i");
      if (blades) {
        animationsRef.current = Array.from(blades, (item, i) =>
          item.animate(
            [
              { transform: "rotate(-24deg) scaleY(.78)" },
              { transform: "translateY(-14%) rotate(24deg) scaleY(1.03)" },
            ],
            {
              duration: MOTION_DURATION_MS,
              delay: i * SPINE_STAGGER_MS,
              easing,
              fill: "backwards",
              direction: "alternate",
              iterations: 2,
            },
          ),
        );
      }

      const start = performance.now();
      const draw = (now: number) => {
        const phase = Math.min(
          2,
          Math.max(0, (now - start) / MOTION_DURATION_MS),
        );
        const time = 1 - Math.abs(1 - phase);
        // Solve x(t) for the normalized elapsed time, then plot the corresponding y(t).
        let low = 0;
        let high = 1;
        for (let i = 0; i < SOLVER_ITERATIONS; i++) {
          const mid = (low + high) / 2;
          if (cubicBezierValue(mid, px1, px2) < time) low = mid;
          else high = mid;
        }
        tracerRef.current?.setAttribute("cx", String(10 + 180 * time));
        tracerRef.current?.setAttribute(
          "cy",
          String(172 - cubicBezierValue(high, py1, py2) * 144),
        );
        if (phase < 2) {
          frameRef.current = requestAnimationFrame(draw);
        } else {
          frameRef.current = 0;
        }
      };

      frameRef.current = requestAnimationFrame(draw);
    },
    [stop],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let introduced = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          stop();
        } else if (!introduced) {
          introduced = true;
          if (!reduced.matches) play(easeIndexRef.current);
        }
      },
      { threshold: INTERSECTION_THRESHOLD },
    );

    reduced.addEventListener("change", stop);
    observer.observe(track);

    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", stop);
      stop();
    };
  }, [play, stop]);

  const handleSelectEase = (index: number) => {
    stop();
    easeIndexRef.current = index;
    setEaseIndex(index);
    setStatus("");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      play(index);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(easeCss);
      setStatus("Timing function copied");
    } catch {
      const code = codeRef.current;
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setStatus("Text selected. Use your device’s copy command.");
    }
  };

  return (
    <section className="chapter lab" id="motion" aria-labelledby="motion-title">
      <div className="lab-intro">
        <p className="folio">
          <span>02</span> Interactive study
        </p>
        <h2 id="motion-title">
          Motion lab<span className="stop">.</span>
        </h2>
        <p>
          Try a timing curve on the same sequence of shapes. Copy the CSS to use
          it in your own transitions.
        </p>
        <a className="text-link" href="/directory/?category=animation">
          Explore animation tools <Icon name="ArrowUpRight" />
        </a>
      </div>
      <div className="lab-playground">
        <div className="lab-choices" role="group" aria-label="Timing curve">
          {EASE_PRESETS.map((item, index) => (
            <button
              key={item.label}
              type="button"
              data-ease={index}
              aria-pressed={easeIndex === index}
              onClick={() => handleSelectEase(index)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div id="track" ref={trackRef} aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none">
            <path
              stroke="currentColor"
              opacity=".23"
              d="M10 28H190V172H10ZM10 64H190M10 100H190M10 136H190M55 28V172M100 28V172M145 28V172"
            />
            <path
              id="curve"
              stroke="currentColor"
              strokeWidth={3}
              d={curvePath}
            />
            <circle
              ref={tracerRef}
              id="tracer"
              r={6}
              fill="currentColor"
              cx="190"
              cy="28"
            />
          </svg>
          <div id="spines" ref={spinesRef}>
            {SPINE_INDICES.map((index) => (
              <i key={index} />
            ))}
          </div>
        </div>
        <div className="lab-output">
          <button
            id="replay"
            className="text-link"
            type="button"
            onClick={() => play(easeIndex)}
          >
            <Icon name="Play" />
            Replay
          </button>
          <button
            id="copy-ease"
            type="button"
            title="Copy CSS timing function"
            onClick={() => {
              void handleCopy();
            }}
          >
            <code id="ease-css" ref={codeRef}>
              {easeCss}
            </code>
            <Icon name="Copy" />
          </button>
        </div>
        <div role="status" id="lab-status">
          {status}
        </div>
      </div>
    </section>
  );
}
