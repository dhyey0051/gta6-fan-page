import { useEffect } from "react";
import gsap from "gsap";
import { ensureGsap } from "./scrollAnimations";

/**
 * CINEMATIC SCROLL CHOREOGRAPHY — chapter pattern inspired by Rockstar's
 * official GTA VI page (an inspiration, not a clone): full-screen scenes are
 * PINNED while the scroll drives a slow zoom / crossfade inside them, huge
 * typography drifts against the scroll, and chapters hand over to each other
 * instead of simply stacking.
 *
 * Mechanisms:
 *  (a) HERO → LEONIDA HANDOVER — the hero is pinned for an extra ~110% of
 *      viewport scroll; its 3D stage scales up and burns down in opacity
 *      while the editorial layer lifts away, so Welcome takes over like a
 *      scene change rather than a page break.
 *  (b) PINNED ARTWORK MOMENTS — the Welcome map frame and each Duo character
 *      plate are pinned briefly while their visual zooms slowly
 *      (map image / character plate scale 1 → ~1.12) and their caption /
 *      heading layer shifts, mimicking a camera push-in.
 *  (c) GHOST TYPOGRAPHY — every section masthead title drifts horizontally
 *      against the scroll direction, scrub-linked to its own section, and
 *      the Duo ghost backdrop image parallaxes vertically.
 *  (d) STATEMENT PIN — the "WE WAITED 12 YEARS" statement is pinned while
 *      its giant lines drift horizontally and settle in scale, and the
 *      welcome line + body rise into place (the fan-site "waited" beat).
 *  (e) CAST STRIP PIN — the slanted-panel strip is pinned briefly while
 *      its panels settle from a staggered wave and the frame scales true.
 *  (f) CHAPTER DE-ZOOM — every supporting-cast chapter's media frame
 *      starts pushed-in (scale 1.07, plate + cutout together so the pop-out
 *      stays aligned) and eases back to true as the chapter crosses the
 *      viewport, scrub-driven; chapter names drift in alongside.
 *  (g) TRIPTYCH ECHO — the relationship triptych's side panels swing in
 *      from slight rotation/offset while the centre panel grows, a quiet
 *      nod to the "Ride or Die" card sequence.
 *  (h) AMBIENT ZOOM — each ambient backdrop layer slow-zooms (1.12 → 1)
 *      scrubbed to its own chapter's traversal, so the crossfading
 *      backgrounds also breathe with scroll progress, never with time.
 *
 * Everything is created inside gsap.matchMedia under
 * (prefers-reduced-motion: no-preference); under reduced motion nothing is
 * pinned, scaled or drifted. All tweens/triggers are killed on cleanup.
 */
export function useCinematicScroll() {
  useEffect(() => {
    ensureGsap();
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<() => void> = [];
      const track = (tween: gsap.core.Tween | gsap.core.Timeline) => {
        cleanups.push(() => {
          tween.scrollTrigger?.kill();
          tween.kill();
        });
        return tween;
      };

      /* ── (a) Pinned hero → Leonida handover ─────────────────────────── */
      const hero = document.querySelector<HTMLElement>(".hero");
      if (hero) {
        const stage = hero.querySelector<HTMLElement>(".hero__stage");
        const inner = hero.querySelector<HTMLElement>(".hero__inner");
        const marquee = hero.querySelector<HTMLElement>(".marquee");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "+=110%",
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
          },
        });
        /* fromTo with EXPLICIT start values is load-bearing here: the
           stage's CSS starts it at opacity 0 (a fade-in transition adds
           .is-in), and a plain .to() tween captures that 0 as its start
           value — GSAP's inline style then pins the stage invisible at
           rest and the hero video never shows. Starting the tween at
           opacity 1 keeps the stage fully visible until the scroll
           handover actually begins. */
        if (stage) tl.fromTo(stage, { scale: 1, opacity: 1 }, { scale: 1.16, opacity: 0.22 }, 0);
        if (inner) tl.fromTo(inner, { yPercent: 0, opacity: 1 }, { yPercent: -8, opacity: 0 }, 0);
        if (marquee) tl.fromTo(marquee, { opacity: 1 }, { opacity: 0 }, 0);
        cleanups.push(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
      }

      /* ── (b1) Pinned map moment — slow push-in on the archive's Leonida map ── */
      const mapFrame = document.querySelector<HTMLElement>(".welcome__map--image");
      if (mapFrame) {
        const cine = mapFrame.querySelector<HTMLElement>(".leonida-map__cine");
        const caption = mapFrame.querySelector<HTMLElement>(".leonida-map__caption");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: mapFrame,
            start: "top top",
            end: "+=60%",
            scrub: 0.5,
            pin: true,
            anticipatePin: 1,
          },
        });
        // The cinematic push-in lives on the OUTER .leonida-map__cine wrapper;
        // the region-selection zoom lives on the INNER .leonida-map__zoom box
        // (React state + CSS transition), so the two transforms never fight.
        if (cine) tl.fromTo(cine, { scale: 1 }, { scale: 1.09 }, 0);
        if (caption) tl.fromTo(caption, { y: 16, opacity: 0.5 }, { y: 0, opacity: 1 }, 0);
        cleanups.push(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
      }

      /* ── (b2) Protagonist stage push-in — the sunset stage behind each
         lead's hero still zooms slowly as the chapter crosses (V5: the
         retired .cc__plate target is now .protag__stage). */
      document
        .querySelectorAll<HTMLElement>(".protag .protag__stage")
        .forEach((stage) => {
          const bg = stage.querySelector<HTMLElement>(".protag__stage-bg");
          if (!bg) return;
          track(
            gsap.fromTo(
              bg,
              { scale: 1 },
              {
                scale: 1.14,
                ease: "none",
                scrollTrigger: {
                  trigger: stage,
                  start: "top 88%",
                  end: "bottom 30%",
                  scrub: 0.5,
                },
              },
            ),
          );
        });

      /* ── (c) Ghost typography drift — masthead titles move with scroll ── */
      document
        .querySelectorAll<HTMLElement>(".masthead__title")
        .forEach((title, i) => {
          const section = title.closest("section") ?? title;
          track(
            gsap.fromTo(
              title,
              { xPercent: i % 2 === 0 ? -1.6 : 0.6 },
              {
                xPercent: i % 2 === 0 ? 0.6 : -1.6,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.7,
                },
              },
            ),
          );
        });

      /* ── (d) Pinned statement — "WE WAITED 12 YEARS" ────────────────── */
      const statement = document.querySelector<HTMLElement>(".statement");
      if (statement) {
        const lines = statement.querySelector<HTMLElement>(".statement__lines");
        const second = statement.querySelector<HTMLElement>(".statement__second");
        const body = statement.querySelector<HTMLElement>(".statement__body");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: statement,
            start: "top top",
            end: "+=85%",
            scrub: 0.8,
            pin: true,
            anticipatePin: 1,
          },
        });
        if (lines)
          tl.fromTo(
            lines,
            { xPercent: 2.2, scale: 1.05 },
            { xPercent: -2.2, scale: 1 },
            0,
          );
        if (second)
          tl.fromTo(second, { y: 44, opacity: 0.2 }, { y: 0, opacity: 1 }, 0.12);
        if (body)
          tl.fromTo(body, { y: 30, opacity: 0.25 }, { y: 0, opacity: 1 }, 0.28);
        cleanups.push(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
      }

      /* ── (e) Pinned cast strip — panels settle from a staggered wave ── */
      const strip = document.querySelector<HTMLElement>(".strip");
      if (strip) {
        const panels = strip.querySelectorAll<HTMLElement>(".strip__panel");
        const head = strip.querySelector<HTMLElement>(".strip__heading");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: strip,
            start: "top 14%",
            end: "+=55%",
            scrub: 0.8,
            pin: true,
            anticipatePin: 1,
          },
        });
        tl.fromTo(strip, { scale: 0.985 }, { scale: 1 }, 0);
        if (head) tl.fromTo(head, { xPercent: -1.4 }, { xPercent: 0 }, 0);
        panels.forEach((panel, i) => {
          tl.fromTo(
            panel,
            { yPercent: i % 2 === 0 ? 3.2 : -1.6 },
            { yPercent: 0 },
            0,
          );
        });
        cleanups.push(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
      }

      /* ── (f) Chapter de-zoom — cast chapters settle as they cross ────── */
      document.querySelectorAll<HTMLElement>(".cast__card").forEach((card) => {
        /* The zoom is applied to the whole media frame (plate + cutout
           together) so the pop-out layer stays pixel-aligned with the
           artwork beneath it at every point of the scrub. */
        const media = card.querySelector<HTMLElement>(".cast__media");
        if (media) {
          track(
            gsap.fromTo(
              media,
              { scale: 1.07 },
              {
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top 96%",
                  end: "top 38%",
                  scrub: 0.6,
                },
              },
            ),
          );
        }
        const name = card.querySelector<HTMLElement>(".cast__name");
        if (name) {
          track(
            gsap.fromTo(
              name,
              { xPercent: -2.5 },
              {
                xPercent: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top 96%",
                  end: "top 45%",
                  scrub: 0.6,
                },
              },
            ),
          );
        }
      });

      /* ── (f2) Protagonist chapters — hero media de-zooms (stage + framed
         still + cutout move as one box, so the pop-out stays aligned) and
         the huge name drifts in, same scrub language as the cast. */
      document.querySelectorAll<HTMLElement>(".protag").forEach((chapter) => {
        const media = chapter.querySelector<HTMLElement>(".protag__media");
        if (media) {
          track(
            gsap.fromTo(
              media,
              { scale: 1.045 },
              {
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: chapter,
                  start: "top 96%",
                  end: "top 38%",
                  scrub: 0.6,
                },
              },
            ),
          );
        }
        const name = chapter.querySelector<HTMLElement>(".protag__name");
        if (name) {
          track(
            gsap.fromTo(
              name,
              { xPercent: -1.8 },
              {
                xPercent: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: chapter,
                  start: "top 96%",
                  end: "top 45%",
                  scrub: 0.6,
                },
              },
            ),
          );
        }
      });

      /* ── (g) Triptych echo — side panels swing in, centre grows ─────── */
      const tripItems = document.querySelectorAll<HTMLElement>(
        ".duo__triptych-item",
      );
      if (tripItems.length === 3) {
        const [left, centre, right] = Array.from(tripItems);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: ".duo__triptych",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.8,
          },
        });
        tl.fromTo(
          left,
          { xPercent: -5, rotation: -1.6 },
          { xPercent: 0, rotation: 0 },
          0,
        )
          .fromTo(
            right,
            { xPercent: 5, rotation: 1.6 },
            { xPercent: 0, rotation: 0 },
            0,
          )
          .fromTo(centre, { scale: 0.965 }, { scale: 1.015 }, 0);
        cleanups.push(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
      }

      /* ── (h) Ambient backdrop — slow zoom scrubbed per chapter ──────── */
      const chapterTriggers: Array<string> = [
        ".hero",
        "#welcome",
        "#duo",
        "#vehicles",
        "#timeline",
        "footer",
      ];
      document
        .querySelectorAll<HTMLElement>(".ambient-backdrop__layer")
        .forEach((layer, i) => {
          const triggerSel = chapterTriggers[i];
          if (!triggerSel) return;
          const triggerEl = document.querySelector<HTMLElement>(triggerSel);
          if (!triggerEl) return;
          track(
            gsap.fromTo(
              layer,
              { scale: 1.12 },
              {
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: triggerEl,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.8,
                },
              },
            ),
          );
        });

      /* ── (c2) Ghost backdrop parallax in Duo / Timeline ──────────────── */
      document
        .querySelectorAll<HTMLElement>(".ghost-backdrop__img")
        .forEach((img) => {
          const section = img.closest("section") ?? img;
          track(
            gsap.fromTo(
              img,
              { yPercent: -6 },
              {
                yPercent: 6,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.7,
                },
              },
            ),
          );
        });

      /* ── (i) V9 TYPO-MOTION — scroll-triggered title transformations,
         heading/body parallax at different rates, footer wordmark settle.
         Transform-only (composites, no layout shift); amplitudes soften
         on small screens so phones stay jank-free. The masthead scale/
         skew tween composes with (c)'s xPercent drift on the same
         element — GSAP merges both into one transform. */
      const soft = window.innerWidth < 760 ? 0.45 : 1;
      document
        .querySelectorAll<HTMLElement>(".masthead__title")
        .forEach((title) => {
          const section = title.closest("section") ?? title;
          track(
            gsap.fromTo(
              title,
              { scale: 1 - 0.055 * soft, skewX: -1.6 * soft, yPercent: 2.4 * soft },
              {
                scale: 1,
                skewX: 0,
                yPercent: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top 92%",
                  end: "top 18%",
                  scrub: 0.6,
                },
              },
            ),
          );
        });

      /* Body copy parallaxes AGAINST the headings: masthead asides drift
         vertically at their own rate while titles drift horizontally. */
      document
        .querySelectorAll<HTMLElement>(".masthead__aside")
        .forEach((aside) => {
          const section = aside.closest("section") ?? aside;
          track(
            gsap.fromTo(
              aside,
              { y: 30 * soft },
              {
                y: -30 * soft,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.8,
                },
              },
            ),
          );
        });

      /* Protagonist quote headlines rise at a slower rate than their
         names (which already de-zoom/drift in (f2)) — layered parallax
         inside each chapter. */
      document
        .querySelectorAll<HTMLElement>(".protag__quote, .protag__headline")
        .forEach((el) => {
          const chapter = el.closest(".protag") ?? el;
          track(
            gsap.fromTo(
              el,
              { yPercent: 9 * soft },
              {
                yPercent: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: chapter,
                  start: "top 95%",
                  end: "top 35%",
                  scrub: 0.7,
                },
              },
            ),
          );
        });

      /* Footer wordmark settles from a slight push-in as it arrives. */
      const mark = document.querySelector<HTMLElement>(".footer__mark");
      if (mark) {
        track(
          gsap.fromTo(
            mark,
            { scale: 0.93, yPercent: 4 },
            {
              scale: 1,
              yPercent: 0,
              ease: "none",
              scrollTrigger: {
                trigger: mark,
                start: "top 98%",
                end: "top 55%",
                scrub: 0.6,
              },
            },
          ),
        );
      }

      return () => {
        cleanups.forEach((fn) => fn());
      };
    });

    return () => {
      mm.revert();
    };
  }, []);
}
