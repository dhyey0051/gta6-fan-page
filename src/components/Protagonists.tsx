import { useEffect, useRef, useState } from "react";
import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAsset } from "../config/assets";
import { ArtworkPlate } from "./ArtworkPlate";
import { Reveal } from "./Reveal";
import "./protagonists.css";

type Character = (typeof siteContent.duo.characters)[number];

/**
 * Solo cutouts for the protagonists — background removed locally (rembg
 * u2net) from each lead's own solo screenshot (official Rockstar
 * screenshots download, verified solo frames): Jason beside his Principe
 * sport bike (Jason_Duval_01) and Lucia on hers outside the liquor bar
 * (Lucia_Caminos_03). Layered pixel-aligned over the framed hero still so
 * ONLY the protagonist lifts out of the frame on pointer approach.
 */
const PROTAG_CUTOUTS: Record<string, string> = {
  jason: "/art/cutouts/jason-solo.png",
  lucia: "/art/cutouts/lucia-solo.png",
};

/**
 * Name-side portraits (V6) — a portrait-orientation solo shot set beside
 * each lead's huge name. Verified (perceptual hash + visual check) to be
 * DIFFERENT frames from both the hero still and all four gallery images
 * below: Jason on a neon street at night with his phone, Lucia mid-fight
 * in the gym.
 */
const PROTAG_PORTRAITS: Record<string, { src: string; alt: string }> = {
  jason: {
    src: "/art/jason-portrait.webp",
    alt: "Jason Duval on a neon-lit Vice City street at night, phone in hand — official screenshot",
  },
  lucia: {
    src: "/art/lucia-portrait.webp",
    alt: "Lucia Caminos mid-fight in a gym, gloves up — official screenshot",
  },
};

/**
 * THE PROTAGONISTS — Jason & Lucia's own page, in the peach-site pattern
 * the contributor supplied on video: near-black chapter, HUGE cream condensed name,
 * the dossier's lead line as a big pink headline, full bio in white, a
 * facts strip (confirmed line + fan tactical gauges + tags), a wide hero
 * still with the character-only pop-out, then a loose scattered masonry
 * gallery of SOLO screenshots (official Rockstar screenshots download —
 * every frame visually verified to feature only that protagonist).
 */
export function Protagonists({
  onInspect,
}: {
  onInspect: (asset: ArtAsset) => void;
}) {
  const c = siteContent.duo;

  return (
    <div className="protags">
      <div className="protags__head">
        <span className="label protags__kicker">{c.protagKicker}</span>
        <p className="protags__lead">{c.protagLead}</p>
      </div>

      {c.characters.map((ch) => (
        <ProtagChapter key={ch.id} character={ch} onInspect={onInspect} />
      ))}
    </div>
  );
}

function ProtagChapter({
  character,
  onInspect,
}: {
  character: Character;
  onInspect: (asset: ArtAsset) => void;
}) {
  const c = siteContent.duo;
  const hero: ArtAsset = artAssets[character.heroKey];
  const cutoutSrc = PROTAG_CUTOUTS[character.id];

  const chapterRef = useRef<HTMLElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = chapterRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Character-only pop-out, driven by pointer proximity to the hero
     frame: only the transparent solo cutout rises out of the frame; the
     framed screenshot underneath stays exactly where it is. */
  useEffect(() => {
    const slot = slotRef.current;
    const popEl = popRef.current;
    const chapter = chapterRef.current;
    if (!slot || !popEl || !chapter) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    let raf = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let pop = 0;

    const onWindowMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    window.addEventListener("pointermove", onWindowMove, { passive: true });

    const loop = () => {
      const r = slot.getBoundingClientRect();
      const dx =
        pointerX < r.left ? r.left - pointerX : pointerX > r.right ? pointerX - r.right : 0;
      const dy =
        pointerY < r.top ? r.top - pointerY : pointerY > r.bottom ? pointerY - r.bottom : 0;
      const dist = Math.hypot(dx, dy);
      const RANGE = 260;
      const target = Math.max(0, 1 - dist / RANGE);
      pop += (target - pop) * 0.09;
      if (pop > 0.003 || target > 0) {
        const towardX = Math.max(
          -1,
          Math.min(1, (pointerX - (r.left + r.width / 2)) / r.width),
        );
        popEl.style.transform =
          `translate3d(${(towardX * pop * 10).toFixed(1)}px, ${(-pop * 46).toFixed(1)}px, ${(pop * 58).toFixed(1)}px) scale(${(1 + pop * 0.09).toFixed(3)})`;
        chapter.style.setProperty("--pop", pop.toFixed(3));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      cancelAnimationFrame(raf);
      popEl.style.transform = "";
    };
  }, []);

  return (
    <article
      className={`protag protag--${character.id}${inView ? " is-inview" : ""}`}
      id={`chapter-${character.id}`}
      ref={chapterRef}
      aria-labelledby={`protag-${character.id}`}
    >
      <p className="protag__kicker mono">
        {c.selectLabel} {character.ordinal} · {character.role}
      </p>

      <div className="protag__name-row">
        <h3 className="display protag__name" id={`protag-${character.id}`}>
          {character.name}
        </h3>
        {PROTAG_PORTRAITS[character.id] ? (
          <figure className="protag__portrait">
            <img
              src={PROTAG_PORTRAITS[character.id].src}
              alt={PROTAG_PORTRAITS[character.id].alt}
              width={884}
              height={1080}
              loading="lazy"
              decoding="async"
            />
            <figcaption className="mono">
              {character.name.split(" ")[0]} · SOLO PORTRAIT
            </figcaption>
          </figure>
        ) : null}
      </div>

      <p className="protag__headline">{character.headline}</p>

      <p className="protag__bio">{character.bio}</p>

      <div className="protag__facts">
        <blockquote className="protag__quote">
          <span className="label protag__quote-label">{c.quoteLabel}</span>
          <span className="protag__quote-text">“{character.quote}”</span>
        </blockquote>

        <div className="protag__stats">
          <div className="protag__stats-head">
            <span className="label">{c.statsHeading}</span>
            <span className="mono protag__stats-note">{c.statsNote}</span>
          </div>
          <ul className="protag__stat-list">
            {character.stats.map((s, i) => (
              <li className="protag__stat" key={s.label}>
                <span className="protag__stat-label">{s.label}</span>
                <span className="protag__stat-track" aria-hidden="true">
                  <span
                    className="protag__stat-fill"
                    style={{
                      transform: inView ? `scaleX(${s.value / 100})` : undefined,
                      transitionDelay: `${0.15 + i * 0.12}s`,
                    }}
                  />
                </span>
                <span className="protag__stat-value num">
                  {String(s.value).padStart(2, "0")}
                </span>
              </li>
            ))}
          </ul>
          <div className="protag__tags">
            {character.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Hero still — framed solo screenshot, protagonist pops out ── */}
      <div className="protag__media">
        <div className="protag__stage">
          <div className="protag__stage-bg" aria-hidden="true" />
          <div className="protag__slot" ref={slotRef}>
            <button
              type="button"
              className="protag__frame"
              onClick={() => onInspect(hero)}
              aria-label={`View ${character.name} solo screenshot large`}
            >
              <img
                src={hero.src}
                width={hero.width}
                height={hero.height}
                alt={hero.alt}
                loading="lazy"
                decoding="async"
                style={
                  hero.objectPosition
                    ? { objectPosition: hero.objectPosition }
                    : undefined
                }
              />
              <span className="protag__frame-cap mono">
                {hero.id} · SOLO SCREENSHOT — MOVE NEAR: {character.name.split(" ")[0]} POPS OUT
              </span>
            </button>

            {cutoutSrc ? (
              <div className="protag__cutout" ref={popRef} aria-hidden="true">
                <img
                  src={cutoutSrc}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={
                    hero.objectPosition
                      ? { objectPosition: hero.objectPosition }
                      : undefined
                  }
                />
              </div>
            ) : null}
          </div>
          <span className="protag__ordinal numeric" aria-hidden="true">
            {character.ordinal}
          </span>
        </div>
        <p className="protag__media-cap mono">{hero.caption}</p>
      </div>

      {/* ── Solo gallery — loose scattered masonry ───────────────────── */}
      <div className="protag__gallery">
        {character.gallery.map((item, i) => {
          const asset = artAssets[item.assetKey];
          return (
            <Reveal
              key={item.assetKey}
              from="below"
              delay={i * 70}
              className={`protag__gallery-item protag__gallery-item--${i + 1}`}
            >
              <ArtworkPlate
                asset={asset}
                variant="plate"
                caption={item.caption}
                onInspect={onInspect}
              />
            </Reveal>
          );
        })}
      </div>
    </article>
  );
}
