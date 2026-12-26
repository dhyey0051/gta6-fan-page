import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAssetKey } from "../config/assets";
import "./character-strip.css";

/**
 * THE PEOPLE AROUND THEM — slanted-panel cast strip, recreated from the
 * reference layout the contributor supplied: tall parallelogram panels side by side,
 * each character's artwork full-bleed, name in condensed caps at the
 * bottom-left, dark gaps between panels. Hover/focus widens a panel;
 * clicking it OPENS that character's full dedicated page in a
 * full-screen view (V9: the pages keep the protagonists' format from
 * V8 but live behind the click again, per the archive's click-only rule — the
 * strip is the whole section and the index to those pages).
 * Supporting cast ONLY — Jason & Lucia have their own protagonists page
 * above this strip.
 */
interface Panel {
  id: string;
  label: string;
  assetKey: ArtAssetKey;
  objectPosition?: string;
}

/* Panel crops are centred on each character's face as measured in the
   OFFICIAL 3840×2160 landscape artwork (V6 — Rockstar's artwork &
   wallpapers download), so every face sits fully inside its slanted
   panel — Cal's face was previously clipped at the top edge. */
const PANELS: Panel[] = [
  { id: "cal-hampton", label: "CAL HAMPTON", assetKey: "charCalMain", objectPosition: "45% 16%" },
  { id: "brian-heder", label: "BRIAN HEDER", assetKey: "charBrianHeder", objectPosition: "63% 15%" },
  { id: "raul-bautista", label: "RAUL BAUTISTA", assetKey: "charRaulMain", objectPosition: "58% 12%" },
  { id: "boobie-ike", label: "BOOBIE IKE", assetKey: "charBoobieMain", objectPosition: "51% 12%" },
  { id: "drequan-priest", label: "DRE'QUAN PRIEST", assetKey: "charDreQuanMain", objectPosition: "56% 10%" },
  { id: "real-dimez", label: "REAL DIMEZ", assetKey: "charRealDimezMain", objectPosition: "50% 10%" },
  { id: "mendy", label: "MENDY", assetKey: "charMendy", objectPosition: "50% 14%" },
];

export function CharacterStrip({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const c = siteContent.duo;

  return (
    <div className="strip">
      <div className="strip__head">
        <div className="strip__head-left">
          <span className="label strip__kicker">{c.stripKicker}</span>
          <h3 className="display strip__heading">{c.stripHeading}</h3>
        </div>
        <p className="strip__lead">{c.stripLead}</p>
      </div>

      <div className="strip__panels" role="list">
        {PANELS.map((panel) => {
          const asset = artAssets[panel.assetKey];
          const assetPos =
            "objectPosition" in asset ? (asset.objectPosition as string) : undefined;
          const pos = panel.objectPosition ?? assetPos ?? "center";
          return (
            <a
              key={panel.id}
              role="listitem"
              className="strip__panel"
              href={`#cast-${panel.id}`}
              aria-label={`${panel.label} — open full page`}
              onClick={(e) => {
                e.preventDefault();
                onSelect(panel.id);
              }}
            >
              <span className="strip__art" aria-hidden="true">
                <img
                  src={asset.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: pos }}
                />
              </span>
              <span className="strip__scrim" aria-hidden="true" />
              <span className="strip__name display">{panel.label}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
