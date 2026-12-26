import { useEffect, useRef, useState } from "react";
import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAsset } from "../config/assets";
import { ArtworkPlate } from "./ArtworkPlate";
import { Reveal } from "./Reveal";
import { CAST_CUTOUTS } from "./SupportingCast";
import "./protagonists.css";
import "./cast-pages.css";

type CastPage = (typeof siteContent.duo.castPages)[number];

/**
 * THE PEOPLE AROUND THEM — FULL PAGES, CLICK-OPENED (V8 content, V9 shell)
 *
 * the archive's instructions: "arrange their images like u did with jason and
 * lucia" (V8) — each of the seven supporting cast members gets a full
 * page in the SAME format as the protagonists' chapters — huge cream
 * name, pink quote headline, an enlarged portrait beside the name (from
 * the photos the contributor collected), full bio, confirmed line, key-details list,
 * fan tactical gauges, tags, a wide hero still (their existing official
 * artwork) with the character-only pop-out, and a gallery of the archive's
 * photos below.
 *
 * V9: the contributor restated his V6 rule — "character info only opens when we
 * click on that character." The pages therefore no longer sit open in
 * the scroll flow: the strip is the whole section, and clicking a panel
 * opens that character's complete page in this full-screen takeover
 * view (internally scrollable; closes on ×, Escape, or a click on the
 * dimmed backdrop; the page behind is scroll-locked and focus returns
 * to the strip panel on close). Content and polish are exactly V8's —
 * only the presentation changed. Jason & Lucia's pages stay in flow.
 */
export function CastPageOverlay({
  member,
  flip,
  onClose,
  onInspect,
}: {
  member: CastPage;
  flip: boolean;
  onClose: () => void;
  onInspect: (asset: ArtAsset) => void;
}) {
  const c = siteContent.duo;
  const closeRef = useRef<HTMLButtonElement | null>(null);

  /* Escape to close + scroll lock + initial focus on the close button.
     On close, focus returns to the strip panel that opened this view so
     the reader lands back where they were. While the photo lightbox is
     open above this view it owns Escape, so it is left to close first. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".art-lightbox")) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      const panel = document.querySelector<HTMLElement>(
        `.strip__panel[href="#cast-${member.id}"]`,
      );
      panel?.focus({ preventScroll: false });
    };
  }, [member.id, onClose]);

  return (
    <div
      className="cast-view"
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest(".cast-view__stage") || t.closest(".cast-view__bar")) return;
        onClose();
      }}
    >
      <div className="cast-view__scroll">
        <div className="cast-view__bar">
          <span className="label cast-view__bar-label">{c.castKicker}</span>
          <button
            type="button"
            className="cast-view__close"
            ref={closeRef}
            onClick={onClose}
            aria-label={`Close ${member.name} page`}
          >
            ✕
          </button>
        </div>

        <div
          className="cast-view__stage wrap"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`cast-name-${member.id}`}
        >
          <CastChapter member={member} flip={flip} onInspect={onInspect} />
        </div>
      </div>
    </div>
  );
}

function CastChapter({
  member,
  flip,
  onInspect,
}: {
  member: CastPage;
  flip: boolean;
  onInspect: (asset: ArtAsset) => void;
}) {
  const c = siteContent.duo;
  const hero: ArtAsset = artAssets[member.heroKey];
  const portrait: ArtAsset = artAssets[member.portraitKey];
  const cutoutSrc = CAST_CUTOUTS[member.id];
  /* Mendy's painted artwork and Real Dimez's poolside artwork are
     PORTRAIT-format. Forcing them into the leads' 16/9 hero frame
     cropped their faces out of the top — so portrait heroes keep
     their native aspect (exactly how the old dossier overlay showed
     them), in a narrower centred slot. Landscape heroes keep 16/9. */
  const portraitHero = hero.height > hero.width;
  const firstName = member.name.split(" ")[0].replace(/[^A-Z']/gi, "");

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

  /* Character-only pop-out — identical behaviour to the protagonists'
     hero stills: only the transparent cutout layer lifts toward the
     pointer; the framed artwork underneath stays exactly where it is. */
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
      className={`protag cast-page${flip ? " cast-page--flip" : ""}${inView ? " is-inview" : ""}`}
      id={`cast-${member.id}`}
      ref={chapterRef}
      aria-labelledby={`cast-name-${member.id}`}
    >
      <p className="protag__kicker mono">
        Supporting Cast {member.ordinal} · {member.role}
      </p>

      <div className="protag__name-row">
        <h3 className="display protag__name" id={`cast-name-${member.id}`}>
          {member.name}
        </h3>
        <figure className="protag__portrait cast-page__portrait">
          <img
            src={portrait.src}
            width={portrait.width}
            height={portrait.height}
            alt={portrait.alt}
            loading="lazy"
            decoding="async"
          />
          <figcaption className="mono">{member.portraitCaption}</figcaption>
        </figure>
      </div>

      <p className="protag__headline">{member.headline}</p>

      {member.bio.map((para) => (
        <p className="protag__bio" key={para.slice(0, 24)}>
          {para}
        </p>
      ))}

      <div className="protag__facts">
        <div className="cast-page__left">
          {member.quote ? (
            <blockquote className="protag__quote">
              <span className="label protag__quote-label">{c.quoteLabel}</span>
              <span className="protag__quote-text">“{member.quote}”</span>
            </blockquote>
          ) : null}

          <div className="cast-page__details">
            <span className="label cast-page__details-label">KEY DETAILS</span>
            <ul className="cast-page__fact-list">
              {member.facts.map((f) => (
                <li key={f.slice(0, 28)}>{f}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="protag__stats">
          <div className="protag__stats-head">
            <span className="label">{c.statsHeading}</span>
            <span className="mono protag__stats-note">{c.statsNote}</span>
          </div>
          <ul className="protag__stat-list">
            {member.stats.map((s, i) => (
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
            {member.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Hero still — existing official artwork, character pops out ── */}
      <div className="protag__media">
        <div className="protag__stage">
          <div className="protag__stage-bg" aria-hidden="true" />
          <div
            className={`protag__slot${portraitHero ? " cast-page__slot--portrait" : ""}`}
            ref={slotRef}
          >
            <button
              type="button"
              className="protag__frame"
              onClick={() => onInspect(hero)}
              aria-label={`View ${member.name} artwork large`}
            >
              <img
                src={hero.src}
                width={hero.width}
                height={hero.height}
                alt={hero.alt}
                loading="lazy"
                decoding="async"
                style={{
                  ...(portraitHero ? { aspectRatio: hero.aspect } : {}),
                  ...(hero.objectPosition
                    ? { objectPosition: hero.objectPosition }
                    : {}),
                }}
              />
              <span className="protag__frame-cap mono">
                {hero.id} · CHARACTER ARTWORK — MOVE NEAR: {firstName} POPS OUT
              </span>
            </button>

            {cutoutSrc ? (
              <div
                className="protag__cutout"
                ref={popRef}
                aria-hidden="true"
                style={portraitHero ? { aspectRatio: hero.aspect } : undefined}
              >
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
            {member.ordinal}
          </span>
        </div>
        <p className="protag__media-cap mono">{hero.caption}</p>
      </div>

      {/* ── Gallery — the photos the contributor collected for this character ─────── */}
      <div className="protag__gallery">
        {member.gallery.map((item, i) => {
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
