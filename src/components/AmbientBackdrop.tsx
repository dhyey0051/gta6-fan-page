import { useEffect, useState } from "react";
import { artAssets } from "../config/assets";
import "./ambient-backdrop.css";

/**
 * AMBIENT BACKDROP — the Background Artworks set as a living page backdrop.
 *
 * A curated sequence of the archive's Background artworks (one per chapter) sits in
 * a fixed, full-viewport stack behind the page. As the reader scrolls from
 * chapter to chapter, the layers crossfade into each other over ~2.4s with
 * a slow ease — no hard cuts, no flash, no pop-in (every image is preloaded
 * before the stack activates, and a deep plum scrim keeps the artwork
 * ambient and text contrast safe). Under prefers-reduced-motion the stack
 * is static: the first artwork only, no transitions.
 *
 * Curated — not every background artwork is used:
 *   hero → Six Palms at Dusk · welcome → Vice City shoreline ·
 *   duo → Leonida Keys shore · vehicles → Ambrosia dunes ·
 *   timeline → Mount Kalaga ridges · footer → Sunset Sky Ramp.
 */
const CHAPTERS: Array<{ id: string; src: string }> = [
  { id: "hero", src: artAssets.sky16x9.src },
  { id: "welcome", src: artAssets.regionViceCity.src },
  { id: "duo", src: artAssets.regionLeonidaKeys.src },
  { id: "vehicles", src: artAssets.regionAmbrosia.src },
  { id: "timeline", src: artAssets.regionMountKalaga.src },
  { id: "footer", src: artAssets.skyGradient.src },
];

export function AmbientBackdrop() {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);

  /* Preload every layer before activating so crossfades never pop in. */
  useEffect(() => {
    let cancelled = false;
    const loads = CHAPTERS.map(
      (ch) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = ch.src;
        }),
    );
    Promise.all(loads).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /* Track the chapter crossing the viewport centre band. */
  useEffect(() => {
    if (reduced || typeof IntersectionObserver === "undefined") return;
    const targets: Element[] = CHAPTERS.map((ch): Element | null =>
      ch.id === "footer"
        ? document.querySelector("footer")
        : document.getElementById(ch.id),
    ).filter((el): el is Element => Boolean(el));
    if (targets.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const idx =
            e.target.tagName === "FOOTER"
              ? CHAPTERS.length - 1
              : CHAPTERS.findIndex((ch) => ch.id === e.target.id);
          if (idx >= 0) setActive(idx);
        }
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [reduced]);

  const shown = reduced ? 0 : active;

  return (
    <div
      className={`ambient-backdrop${ready ? " is-ready" : ""}`}
      aria-hidden="true"
    >
      {CHAPTERS.map((ch, i) => (
        <div
          key={ch.id}
          className="ambient-backdrop__layer"
          style={{
            backgroundImage: `url(${ch.src})`,
            opacity: shown === i ? 1 : 0,
          }}
        />
      ))}
      <div className="ambient-backdrop__scrim" />
    </div>
  );
}
