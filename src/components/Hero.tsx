import { useEffect, useState } from "react";
import { siteContent } from "../config/siteContent";
import { SplitLines } from "./SplitLines";
import { Marquee } from "./Marquee";
import { useMagnetic } from "../hooks/usePointer";
import "./split.css";
import "./hero.css";

interface HeroProps {
  tier: string;
  webgl: boolean;
  reducedMotion: boolean;
  isDesktop: boolean;
  onEnter: () => void;
  onDossier: () => void;
}

/**
 * SECTION 00 — THE LEONIDA COASTAL ENTRANCE
 *
 * V6: the old procedural 3D city is GONE. The opening visual is real
 * gameplay footage the contributor supplied — a night drive in the yellow Vapid
 * pickup along the Vice City causeway toward the neon skyline
 * (source video fc…1541.mp4, 1.0s–9.0s, crossfaded into a seamless
 * 8-second loop, muted). The Jason & Lucia bonnet-closing scene from
 * the other supplied video is deliberately NOT used here — it is
 * reserved for the ending transition before the footer.
 *
 * Layers back to front: looping gameplay video -> editorial contrast
 * scrim -> cream/outlined typography + spectral ramp rule -> ticker
 * marquee. Under prefers-reduced-motion the poster frame stands still.
 */
export function Hero({ reducedMotion, isDesktop, onEnter, onDossier }: HeroProps) {
  const c = siteContent.hero;
  const [mounted, setMounted] = useState(false);
  const ctaRef = useMagnetic<HTMLButtonElement>(10, 90);

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 60);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className="hero" id="hero" aria-labelledby="hero-title">
      <div className={`hero__stage${mounted ? " is-in" : ""}`}>
        {reducedMotion ? (
          <img
            className="hero__video"
            src="/video/hero-poster.jpg"
            alt=""
            aria-hidden="true"
          />
        ) : (
          <video
            className="hero__video"
            src="/video/hero-drive.mp4"
            poster="/video/hero-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          />
        )}
        <div className="hero__scrim" aria-hidden="true" />
        <div className="hero__scan" aria-hidden="true" />
      </div>

      <div className="hero__inner">
        <div className={`hero__top${mounted ? " is-in" : ""}`}>
          <p className="hero__kicker">
            <span className="hero__dot" aria-hidden="true" />
            {c.kicker}
          </p>
          <p className="hero__issue">{c.issue}</p>
        </div>

        <div className="hero__center">
          <h1
            className="hero__title typo-tilt"
            id="hero-title"
            aria-label={`${c.gameLabel} — ${siteContent.site.title}`}
          >
            <span className="visually-hidden">{`${c.gameLabel}. ${siteContent.site.title}, an unofficial fan archive.`}</span>
            <SplitLines
              as="span"
              className="display display--mega hero__mega split--hero"
              lines={[c.displayWord]}
              onLoad
              delay={mounted ? 140 : 4000}
            />
            <span className="hero__outline-row" aria-hidden="true">
              <span className="hero__rule" />
              <SplitLines
                as="span"
                className="display display--outline hero__outline split--hero"
                lines={[c.displayOutline]}
                onLoad
                delay={mounted ? 340 : 4000}
              />
            </span>
          </h1>

          {/* One controlled LEO-003 sunset spectral citation */}
          <div className={`hero__spectral${mounted ? " is-in" : ""}`} aria-hidden="true" />

          <p className={`hero__subline${mounted ? " is-in" : ""}`}>{c.subline}</p>
        </div>

        <div className={`hero__bottom${mounted ? " is-in" : ""}`}>
          <div className="hero__deck">
            <p className="hero__tagline">{c.tagline}</p>

            <div className="hero__release">
              <p className="hero__dateline display">{c.dateLine}</p>
              <div className="hero__platforms" aria-label="Available on">
                {c.platforms.map((p) => (
                  <span className="hero__platform mono" key={p}>
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="hero__actions">
              <a
                className="btn btn--hero hero__trailer"
                href={c.trailerUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span className="btn__label">▶ {c.trailerCta}</span>
              </a>
              <button type="button" className="btn btn--hero" ref={ctaRef} onClick={onEnter}>
                <span className="btn__label">{c.cta}</span>
                <span className="btn__arrow" aria-hidden="true">
                  ↓
                </span>
              </button>
              <button type="button" className="hero__secondary link" onClick={onDossier}>
                {c.ctaSecondary}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div className="hero__stats" aria-hidden="true">
            {c.stats.map((s) => (
              <div className="hero__stat" key={s.label}>
                <span className="hero__stat-value numeric">{s.value}</span>
                <span className="hero__stat-label">{s.label}</span>
              </div>
            ))}
            <span className="hero__coords mono">{c.coordsLabel}</span>
          </div>

          <div className="hero__scroll" aria-hidden="true">
            <span className="hero__scroll-word">{c.scrollWord}</span>
            <span className="hero__scroll-track">
              <span className="hero__scroll-thumb" />
            </span>
          </div>
        </div>

        <span className="visually-hidden">{c.scrollLabel}</span>
      </div>

      <Marquee items={c.marquee} speed={isDesktop ? 36 : 48} />
    </section>
  );
}
