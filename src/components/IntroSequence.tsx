import { useEffect, useRef, useState } from "react";
import { artAssets, type ArtAssetKey } from "../config/assets";
import "./intro.css";

/**
 * SITE-OPENING INTRO — recreated from the opening the contributor filmed on the
 * tanoliusama fan site, rebuilt with this archive's own assets:
 *   1. Black screen, letterspaced "LEONIDA · 2026" at top-centre.
 *   2. A Leonida sunset field expands from a centre band and the GTA VI
 *      logo (LEO-002, black keyed out locally) settles in the middle.
 *   3. The field melts back to black as NINE images from Rockstar's
 *      official VI page (LEO-050…058) fly in and LOCK INTO the panel
 *      composition of the Official Cover Art — varied-size character
 *      and scene panels with thin black separations, the Jason & Lucia
 *      rooftop duo as the big centre panel, the beach key art seated
 *      just below centre, the keyed VI logo over the middle — the
 *      mosaic holds a beat as a finished "cover"… (V7: all nine tiles
 *      are DISTINCT images — the two cover-art tiles the contributor spotted as
 *      duplicates were replaced with the beach and motel key art.)
 *   4. …then the whole overlay lifts away into the normal page.
 * ~4.1 s total, plays once per page load, click/tap/keypress skips, and
 * under prefers-reduced-motion it never renders — the page opens on the
 * hero directly.
 */

/** Mosaic tiles in ASSEMBLY ORDER (centre duo first, satellites lock in
 *  around it). `area` names the CSS grid area in intro.css; sx/sy are the
 *  scattered start offsets (px) and sr the start rotation — every tile
 *  flies in from its own side of the frame, like cover panels slotting
 *  together. */
const TILES: {
  key: ArtAssetKey;
  area: string;
  sx: number;
  sy: number;
  sr: string;
}[] = [
  { key: "introRooftop", area: "roof", sx: 0, sy: -46, sr: "0deg" },
  { key: "introBeach", area: "cover", sx: 30, sy: 90, sr: "1.2deg" },
  { key: "introMapPoster", area: "poster", sx: -110, sy: -30, sr: "-2deg" },
  { key: "introLockAndLoad", area: "lock", sx: 110, sy: -40, sr: "1.6deg" },
  { key: "introDuo14", area: "duo", sx: -70, sy: 70, sr: "-1.4deg" },
  { key: "introViceCity27", area: "vice", sx: 120, sy: 30, sr: "1deg" },
  { key: "introExtendedLook", area: "ext", sx: 90, sy: 90, sr: "2deg" },
  { key: "introMotel", area: "map", sx: -90, sy: 90, sr: "-1.8deg" },
  { key: "introTrailerPoster", area: "trailer", sx: 0, sy: 110, sr: "0.8deg" },
];

/** Phase boundaries (ms): black → gradient → collage → leaving. */
const T_GRADIENT = 550;
const T_COLLAGE = 1950;
const T_LEAVE = 3450;
const EXIT_MS = 680;

export function IntroSequence({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const doneRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (reduced) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
      return;
    }

    /* Scroll is locked while the intro owns the screen. */
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const later = (fn: () => void, ms: number) => {
      timers.current.push(window.setTimeout(fn, ms));
    };

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      document.body.style.overflow = prevOverflow;
      onDone();
    };

    const leave = () => {
      setLeaving(true);
      later(finish, EXIT_MS);
    };

    later(() => setPhase(1), T_GRADIENT);
    later(() => setPhase(2), T_COLLAGE);
    later(leave, T_LEAVE);

    const skip = () => {
      if (doneRef.current) return;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      setLeaving(true);
      later(finish, 240);
    };
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);

    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      document.body.style.overflow = prevOverflow;
    };
  }, [onDone, reduced]);

  if (reduced) return null;

  const logo = artAssets.logoKeyed;

  return (
    <div
      className={`intro intro--p${phase}${leaving ? " intro--leaving" : ""}`}
      role="status"
      aria-label="Leonida — opening sequence"
    >
      {/* Sunset field (phase 1) — expands from a centre band, then melts
          back to black as the collage assembles. */}
      <div className="intro__field" aria-hidden="true" />

      {/* Cover-art mosaic (phase 2) — the nine official images assemble
          into the Official Cover Art's panel composition. */}
      <div className="intro__grid" aria-hidden="true">
        {TILES.map((tile, i) => {
          const asset = artAssets[tile.key];
          const pos =
            "objectPosition" in asset ? (asset.objectPosition as string) : undefined;
          return (
            <figure
              className="intro__tile"
              key={tile.key}
              style={
                {
                  gridArea: tile.area,
                  "--sx": `${tile.sx}px`,
                  "--sy": `${tile.sy}px`,
                  "--sr": tile.sr,
                  transitionDelay: phase >= 2 ? `${i * 55}ms` : "0ms",
                } as React.CSSProperties
              }
            >
              <img
                src={asset.src}
                alt=""
                decoding="async"
                style={pos ? { objectPosition: pos } : undefined}
              />
            </figure>
          );
        })}
      </div>

      {/* The logo rides above both phases, centred. */}
      <div className="intro__logo">
        <img src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} />
      </div>

      <p className="intro__kicker mono" aria-hidden="true">
        LEONIDA&nbsp;&nbsp;·&nbsp;&nbsp;2026
      </p>

      <p className="intro__skip mono" aria-hidden="true">
        CLICK TO SKIP
      </p>
    </div>
  );
}
