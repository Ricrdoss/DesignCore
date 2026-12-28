import { useEffect, useRef, useState } from "react";
import { LoadError, useCatalog } from "../catalog.js";
import { Icon } from "../icons.js";

const FEATURED_CATEGORIES = [
  { id: "3d", fallbackName: "3D & WebGL" },
  { id: "animation", fallbackName: "Animation" },
  { id: "shaders", fallbackName: "Shaders" },
] as const;

const FEATURE_ANIMATION_DURATION_MS = 270;

export function Hero() {
  const { resources, categories, loading, error, openDetail } = useCatalog();
  const [step, setStep] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const featureRef = useRef<HTMLAnchorElement>(null);
  const previousStepRef = useRef(0);

  const featured = FEATURED_CATEGORIES[step];
  const featuredName =
    categories.find((category) => category.id === featured.id)?.name ??
    featured.fallbackName;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const supportsMotion = window.matchMedia(
      "(min-width: 761px) and (prefers-reduced-motion: no-preference)",
    );
    let disposed = false;
    let started = false;
    let formVisible = false;
    let stopAnimation: (() => void) | undefined;

    const startArtwork = () => {
      if (disposed || started || !formVisible || !supportsMotion.matches) {
        return;
      }
      started = true;
      observer.disconnect();
      supportsMotion.removeEventListener("change", startArtwork);
      void import("../sculpture.js")
        .then(({ animate }) => {
          if (disposed) return;
          stopAnimation = animate(canvas);
        })
        .catch(() => {
          /* Static artwork remains available. */
        });
    };

    const observer = new IntersectionObserver(([entry]) => {
      formVisible = Boolean(entry?.isIntersecting);
      startArtwork();
    });

    supportsMotion.addEventListener("change", startArtwork);
    observer.observe(canvas);

    return () => {
      disposed = true;
      observer.disconnect();
      supportsMotion.removeEventListener("change", startArtwork);
      stopAnimation?.();
    };
  }, []);

  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    canvasRef.current?.dispatchEvent(new Event("change-form"));

    const featureLink = featureRef.current;
    if (
      !featureLink ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const animation = featureLink.animate(
      [
        { opacity: 0, transform: "translateX(-6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: FEATURE_ANIMATION_DURATION_MS },
    );

    return () => {
      animation.cancel();
    };
  }, [step]);

  const handleStep = (delta: number) => {
    setStep(
      (current) =>
        (current + delta + FEATURED_CATEGORIES.length) %
        FEATURED_CATEGORIES.length,
    );
  };

  const handleSurprise = () => {
    if (resources.length === 0) return;
    const randomResource =
      resources[Math.floor(Math.random() * resources.length)];
    if (randomResource) openDetail(randomResource.id);
  };

  const showCounts = !loading && resources.length > 0;

  return (
    <section className="hero" aria-labelledby="headline">
      <div className="hero-content">
        <div className="hero-copy">
          <div className="inventory">
            <span className="rosette" aria-hidden="true" />
            <span id="inventory">
              {error ? (
                <LoadError />
              ) : showCounts ? (
                <>
                  {resources.length} resources <i aria-hidden="true" />{" "}
                  {categories.length} categories
                </>
              ) : (
                "Design & development"
              )}
            </span>
          </div>
          <h1 id="headline">
            <span>
              <span>Web design</span>
            </span>
            <span>
              <span>
                resources<span className="stop">.</span>
              </span>
            </span>
          </h1>
          <p>
            A curated library of tools, frameworks and inspiration for designers
            and developers.
          </p>
          <div className="hero-actions">
            <a className="explore" href="/directory/">
              Explore directory <Icon name="ArrowRight" />
            </a>
            <button
              id="surprise"
              type="button"
              disabled={!resources.length}
              onClick={handleSurprise}
            >
              <Icon name="Shuffle" />
              Surprise me
            </button>
          </div>
        </div>
        <div className="art" aria-hidden="true">
          <picture>
            <source
              id="mobile-still"
              media="(max-width: 760px)"
              srcSet={`/fold-${step}-small.webp`}
            />
            <img
              id="still"
              src={`/fold-${step}.webp`}
              alt=""
              width={1440}
              height={1440}
              fetchPriority="high"
            />
          </picture>
          <canvas
            ref={canvasRef}
            id="form"
            width={1}
            height={1}
            data-form={step}
          />
        </div>
      </div>
      <div className="hero-end">
        <a className="scroll-link" href="#stacks">
          <span className="scroll-tick" aria-hidden="true" />
          Scroll to browse
        </a>
        <div className="showcase" aria-label="Featured categories" role="group">
          <span id="position">{`0${step + 1} / 0${FEATURED_CATEGORIES.length}`}</span>
          <a
            ref={featureRef}
            id="feature"
            data-category={featured.id}
            href={`/directory/?category=${featured.id}`}
            aria-live="polite"
          >
            {featuredName}
            <Icon name="ArrowUpRight" />
          </a>
          <div className="stepper">
            <button
              type="button"
              data-step="-1"
              aria-label="Previous featured category"
              onClick={() => handleStep(-1)}
            >
              <Icon name="ArrowLeft" />
            </button>
            <button
              type="button"
              data-step="1"
              aria-label="Next featured category"
              onClick={() => handleStep(1)}
            >
              <Icon name="ArrowRight" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
