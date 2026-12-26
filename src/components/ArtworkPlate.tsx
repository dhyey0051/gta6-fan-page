import { useEffect, useRef } from "react";
import type { ArtAsset } from "../config/assets";
import "./artwork-plate.css";

interface ArtworkPlateProps {
  asset: ArtAsset;
  variant?: "plate" | "stamp" | "tile";
  caption?: string;
  showCredit?: boolean;
  onInspect?: (asset: ArtAsset) => void;
  className?: string;
}

/**
 * Shared archival display primitive for Rockstar's 256×144 (and 192×144)
 * promotional artwork from the project Art works folders. Plates present the
 * artwork large and full-frame (object-fit: cover) for a cinematic feel.
 */
export function ArtworkPlate({
  asset,
  variant = "plate",
  caption,
  showCredit = false,
  onInspect,
  className = "",
}: ArtworkPlateProps) {
  const inner = (
    <>
      <div
        className="art-plate__media"
        style={{ aspectRatio: asset.aspect }}
      >
        <img
          src={asset.src}
          width={asset.width}
          height={asset.height}
          alt={asset.alt}
          loading="lazy"
          decoding="async"
          style={asset.objectPosition ? { objectPosition: asset.objectPosition } : undefined}
        />
      </div>
      {caption || showCredit ? (
        <figcaption className="art-plate__caption">
          {caption ? <span className="art-plate__title">{caption}</span> : null}
          {showCredit ? <span className="art-plate__credit">{asset.credit}</span> : null}
        </figcaption>
      ) : null}
    </>
  );

  if (onInspect) {
    return (
      <figure className={`art-plate art-plate--${variant} ${className}`.trim()}>
        <button
          type="button"
          className="art-plate__btn"
          onClick={() => onInspect(asset)}
          aria-label={`View ${asset.title} artwork large`}
        >
          {inner}
          <span className="art-plate__zoom mono" aria-hidden="true">
            VIEW LARGE ↗
          </span>
        </button>
      </figure>
    );
  }

  return (
    <figure className={`art-plate art-plate--${variant} ${className}`.trim()}>
      {inner}
    </figure>
  );
}

/**
 * Treatment D: Low-opacity atmospheric backdrop behind typography + heavy scrim.
 * Keeps ≥ 7:1 text contrast while lending authentic Leonida mood.
 */
export function GhostBackdrop({
  asset,
  opacity = 0.14,
}: {
  asset: ArtAsset;
  opacity?: number;
}) {
  return (
    <div className="ghost-backdrop" aria-hidden="true">
      <div
        className="ghost-backdrop__img"
        style={{
          backgroundImage: `url(${asset.src})`,
          opacity,
        }}
      />
      <div className="ghost-backdrop__scrim" />
    </div>
  );
}

/**
 * Large-format lightbox modal so visitors can inspect the artwork at scale.
 *
 * V7 layout & scroll fix (the contributor): the old centred layout clipped tall /
 * vertical images with no way to scroll to them — the overlay had no
 * scrollable area and the image was forced to a fixed width, so a
 * portrait plate ran off the screen. Now the opened view is two
 * columns on wide screens: the IMAGE on the left (contain-fitted to
 * the viewport height, so verticals are fully visible) and the whole
 * detail block on the right in its own scrollable column. The page
 * behind is scroll-locked so wheel/touch input lands in the viewer.
 */
export function AssetLightbox({
  asset,
  onClose,
}: {
  asset: ArtAsset | null;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!asset) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [asset, onClose]);

  if (!asset) return null;

  const portrait = asset.height > asset.width;

  return (
    <div
      className="art-lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby="art-lightbox-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="art-lightbox__panel">
        <div className="art-lightbox__head">
          <span className="label">{asset.id} · ARCHIVE PLATE</span>
          <button
            type="button"
            className="art-lightbox__close mono"
            ref={closeRef}
            onClick={onClose}
          >
            CLOSE [ESC]
          </button>
        </div>

        <div className="art-lightbox__cols">
          <div className={`art-lightbox__stage${portrait ? " is-portrait" : ""}`}>
            <img src={asset.src} width={asset.width} height={asset.height} alt={asset.alt} />
          </div>

          <div className="art-lightbox__details">
            <h3 className="display display--md art-lightbox__title" id="art-lightbox-title">
              {asset.title}
            </h3>
            <p className="art-lightbox__desc">{asset.alt}.</p>
            <p className="art-lightbox__meta mono">
              {asset.caption} · {asset.credit}
            </p>
            <p className="art-lightbox__meta mono">
              ORIGINAL PLATE · {asset.width} × {asset.height} PX
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
