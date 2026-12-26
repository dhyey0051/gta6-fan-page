import { useEffect, useRef } from "react";
import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAsset } from "../config/assets";
import { ArtworkPlate } from "./ArtworkPlate";
import "./supporting-cast.css";

/**
 * Transparent character cutouts for the supporting cast — background
 * removed locally (rembg) from each member's own lead artwork, layered
 * pixel-aligned over the framed scene so ONLY the character pops out.
 * V6: Cal, Boobie, Brian, Dre'Quan and Raul lead with the official
 * 3840×2160 originals from Rockstar's artwork & wallpapers download,
 * cutouts regenerated from those.
 */
export const CAST_CUTOUTS: Record<string, string> = {
  "cal-hampton": "/art/cutouts/cal-hampton.png",
  "boobie-ike": "/art/cutouts/boobie-ike.png",
  "real-dimez": "/art/cutouts/real-dimez.png",
  "brian-heder": "/art/cutouts/brian-heder.png",
  "drequan-priest": "/art/cutouts/drequan-priest.png",
  "raul-bautista": "/art/cutouts/raul-bautista.png",
  mendy: "/art/cutouts/mendy.png",
};

type Member = (typeof siteContent.duo.supportingCast)[number];

/**
 * CAST DOSSIER OVERLAY (V6 — click-only cast details)
 *
 * the archive's instruction: in THE PEOPLE AROUND THEM, character details appear
 * ONLY when clicked, never laid out in the scroll flow. The strip is now
 * the whole section; clicking a face opens this dossier dialog with the
 * full chapter content — huge name, confirmed line, full bio, large
 * artwork with the character-only pop-out, and Mendy's first-look plate.
 * Closes on backdrop click, the × button, or Escape; page scroll locks
 * while it is open.
 */
export function CastDetailOverlay({
  member,
  onClose,
  onInspect,
}: {
  member: Member;
  onClose: () => void;
  onInspect: (asset: ArtAsset) => void;
}) {
  const c = siteContent.duo;
  const art = member.assetKey ? artAssets[member.assetKey] : null;
  const secondary =
    "secondaryKey" in member && member.secondaryKey
      ? artAssets[member.secondaryKey]
      : null;
  const secondaryNote =
    "secondaryNote" in member ? (member.secondaryNote as string) : null;
  const cutoutSrc = CAST_CUTOUTS[member.id];
  const artPos =
    art && "objectPosition" in art ? (art.objectPosition as string) : undefined;

  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  /* Escape to close + scroll lock + initial focus. On close, focus
     returns to whatever opened the dossier (the strip panel) so the
     reader lands back where they were instead of losing their place
     to a focus-reset scroll jump when the close button unmounts. */
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (opener && opener !== document.body && typeof opener.focus === "function") {
        opener.focus({ preventScroll: false });
      }
    };
  }, [onClose]);

  /* Character-only pop-out inside the opened dossier: only the cutout
     layer lifts toward the pointer; the framed scene stays still. */
  useEffect(() => {
    const media = mediaRef.current;
    const popEl = popRef.current;
    if (!media || !popEl) return;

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
      const r = media.getBoundingClientRect();
      const dx =
        pointerX < r.left ? r.left - pointerX : pointerX > r.right ? pointerX - r.right : 0;
      const dy =
        pointerY < r.top ? r.top - pointerY : pointerY > r.bottom ? pointerY - r.bottom : 0;
      const dist = Math.hypot(dx, dy);
      const RANGE = 220;
      const target = Math.max(0, 1 - dist / RANGE);
      pop += (target - pop) * 0.09;
      if (pop > 0.003 || target > 0) {
        const towardX = Math.max(
          -1,
          Math.min(1, (pointerX - (r.left + r.width / 2)) / r.width),
        );
        popEl.style.transform =
          `translate3d(${(towardX * pop * 8).toFixed(1)}px, ${(-pop * 30).toFixed(1)}px, ${(pop * 44).toFixed(1)}px) scale(${(1 + pop * 0.09).toFixed(3)})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      cancelAnimationFrame(raf);
      popEl.style.transform = "";
    };
  }, [member.id]);

  return (
    <div
      className="cast-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="cast-overlay__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`cast-overlay-${member.id}`}
        ref={panelRef}
      >
        <div className="cast-overlay__bar">
          <span className="label">{c.supportingHeading}</span>
          <button
            type="button"
            className="cast-overlay__close"
            ref={closeRef}
            onClick={onClose}
            aria-label={`Close ${member.name} dossier`}
          >
            ✕
          </button>
        </div>

        {/* V7 layout (the contributor): the artwork sits on the LEFT and the whole
            dossier — name, quote, bio, photos — runs down the RIGHT in
            its own scrollable column, so vertical artwork and long
            details are always reachable. */}
        <div className="cast-overlay__cols">
          <div className="cast-overlay__media-col">
            {art ? (
              <div className="cast__media cast-overlay__media" ref={mediaRef}>
                <ArtworkPlate
                  asset={art}
                  variant="plate"
                  caption={member.artNote}
                  onInspect={onInspect}
                />
                {cutoutSrc ? (
                  <div
                    className="cast__cutout"
                    ref={popRef}
                    aria-hidden="true"
                    style={{ aspectRatio: art.aspect }}
                  >
                    <img
                      src={cutoutSrc}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style={artPos ? { objectPosition: artPos } : undefined}
                    />
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="cast__media cast__media--monogram">
                <div className="cast__monogram-box" aria-hidden="true">
                  <span className="display cast__monogram-letters">{member.initials}</span>
                  <span className="mono cast__monogram-note">{member.artNote}</span>
                </div>
              </div>
            )}
          </div>

          <div className="cast-overlay__details">
            <div className="cast-overlay__top">
              <span className="mono cast__role">{member.role}</span>
              <span className="mono cast__initials" aria-hidden="true">
                {member.initials}
              </span>
            </div>

            <h3 className="display cast-overlay__name" id={`cast-overlay-${member.id}`}>
              {member.name}
            </h3>
            {member.quote ? (
              <blockquote className="cast__quote">“{member.quote}”</blockquote>
            ) : null}

            <p className="cast__bio">{member.bio}</p>
            <p className="cast__source mono">{member.artNote}</p>

            {secondary ? (
              <figure className="cast__secondary">
                <ArtworkPlate
                  asset={secondary}
                  variant="plate"
                  caption={secondary.caption}
                  onInspect={onInspect}
                />
                {secondaryNote ? (
                  <figcaption className="cast__secondary-note">{secondaryNote}</figcaption>
                ) : null}
              </figure>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
