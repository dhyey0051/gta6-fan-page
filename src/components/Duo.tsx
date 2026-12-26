import { useCallback, useState } from "react";
import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAsset } from "../config/assets";
import { SectionHeading } from "./SectionHeading";
import { Protagonists } from "./Protagonists";
import { CharacterStrip } from "./CharacterStrip";
import { CastPageOverlay } from "./CastPages";
import { ArtworkPlate, AssetLightbox, GhostBackdrop } from "./ArtworkPlate";
import "./duo.css";

/**
 * SECTION 02 — JASON, LUCIA & SUPPORTING CAST
 *
 * V5 structure: the two leads get their own protagonists page first
 * (peach-pattern dossiers with solo-screenshot galleries and pop-outs),
 * the three-temperature relationship triptych stays as the shared
 * "together" beat, then THE PEOPLE AROUND THEM strip (supporting cast
 * only).
 *
 * V6: cast details moved into a click-only dossier overlay.
 * V8: per the archive's instruction ("arrange their images like u did with
 * jason and lucia"), every cast member got a full dedicated page in the
 * protagonists' format, laid out in the flow below the strip.
 * V9: the contributor restated the click-only rule — the V8 pages keep their full
 * content and format but no longer sit open in the flow: the strip is
 * the section, and clicking a panel opens that character's page in a
 * full-screen takeover view. Photos open in the V7 lightbox as before.
 */
export function Duo() {
  const c = siteContent.duo;
  const [inspectAsset, setInspectAsset] = useState<ArtAsset | null>(null);
  const [openCastId, setOpenCastId] = useState<string | null>(null);

  const closeCast = useCallback(() => setOpenCastId(null), []);
  const openIndex = c.castPages.findIndex((m) => m.id === openCastId);
  const openMember = openIndex >= 0 ? c.castPages[openIndex] : null;

  return (
    <section className="section duo" id="duo" aria-labelledby="duo-title">
      <GhostBackdrop asset={artAssets.charJasonLucia} opacity={0.14} />

      <div className="wrap duo__inner">
        <SectionHeading
          id="duo-title"
          index={c.index}
          kicker={c.kicker}
          headingLines={c.headingLines}
          aside={<p>{c.lead}</p>}
        />

        <Protagonists onInspect={setInspectAsset} />

        {/* ── Three-Temperature Relationship Triptych ───────────────────── */}
        <div className="duo__triptych">
          <div className="duo__triptych-head">
            <span className="label">{c.triptychHeading}</span>
            <p className="duo__triptych-lead">{c.triptychLead}</p>
          </div>
          <div className="duo__triptych-grid">
            {c.triptych.map((panel) => {
              const asset = artAssets[panel.assetKey];
              return (
                <div className="duo__triptych-item" key={panel.id}>
                  <span className="mono duo__triptych-reg">{panel.register}</span>
                  <ArtworkPlate
                    asset={asset}
                    variant="plate"
                    caption={panel.caption}
                    onInspect={setInspectAsset}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <CharacterStrip onSelect={(id) => setOpenCastId(id)} />

        <div className="duo__foot">
          <p className="duo__disclaimer">{c.disclaimer}</p>
          <p className="duo__hint mono">{c.footnote}</p>
        </div>
      </div>

      {openMember ? (
        <CastPageOverlay
          member={openMember}
          flip={openIndex % 2 === 1}
          onClose={closeCast}
          onInspect={setInspectAsset}
        />
      ) : null}

      <AssetLightbox asset={inspectAsset} onClose={() => setInspectAsset(null)} />
    </section>
  );
}
