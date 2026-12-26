import { lazy, Suspense, useState } from "react";
import { siteContent } from "../config/siteContent";
import { artAssets, type ArtAsset } from "../config/assets";
import { SectionHeading } from "./SectionHeading";
import { ArtworkPlate, AssetLightbox } from "./ArtworkPlate";
import type { QualityTier } from "../config/sceneConfig";
import "./vehicles.css";

const LazyGallardoCanvas = lazy(() =>
  import("../scenes/GallardoScene").then((m) => ({ default: m.GallardoCanvas })),
);

/**
 * SECTION 03 — VEHICLES & WILDLIFE
 *
 * V6: the stage now carries the archive's own Lamborghini Gallardo model on a
 * sunset showroom turntable (GallardoScene). Per the archive's instruction the
 * stage has NO controls at all — no doors button, no rotate buttons, no
 * camera presets, no drag — the car simply turns on its own. Below it,
 * the artwork-evidenced vehicle catalogue stays as a pure display grid.
 * Removed in V6 at the archive's instruction: the "Evidence discipline" note,
 * the WILDLIFE IN OFFICIAL ARTWORK showcase, and the COVER MOSAIC
 * DECOMPOSITION grid (the cover composition now lives in the intro).
 */
export function VehiclesWildlife({
  tier,
  webgl,
  reducedMotion,
}: {
  tier: QualityTier;
  webgl: boolean;
  reducedMotion: boolean;
}) {
  const c = siteContent.vehicles;
  const [inspectAsset, setInspectAsset] = useState<ArtAsset | null>(null);

  return (
    <section className="section vehicles" id="vehicles" aria-labelledby="vehicles-title">
      <div className="wrap">
        <SectionHeading
          id="vehicles-title"
          index={c.index}
          kicker={c.kicker}
          headingLines={c.headingLines}
          aside={<p>{c.lead}</p>}
        />

        {/* ── 3D Gallardo turntable — no controls, car turns on its own ── */}
        <div className="vehicles__stage-card vehicles__stage-card--solo">
          <div className="vehicles__stage-viewer">
            {webgl ? (
              <Suspense
                fallback={
                  <div className="vehicles__stage-fallback">
                    <ArtworkPlate
                      asset={artAssets.shardCar}
                      variant="plate"
                      caption={c.carFallbackNote}
                      onInspect={setInspectAsset}
                    />
                  </div>
                }
              >
                <LazyGallardoCanvas tier={tier} reducedMotion={reducedMotion} />
              </Suspense>
            ) : (
              <div className="vehicles__stage-fallback" data-webgl-fallback="true">
                <ArtworkPlate
                  asset={artAssets.shardCar}
                  variant="plate"
                  caption={c.carFallbackNote}
                  onInspect={setInspectAsset}
                />
              </div>
            )}

            <div className="vehicles__stage-overlay">
              <span className="chip">{c.carModelTitle}</span>
            </div>
          </div>

          <p className="vehicles__stage-sub vehicles__stage-sub--solo">{c.carModelSubtitle}</p>
        </div>

        {/* ── Vehicles catalogue (display only) ─────────────────────────── */}
        <div className="vehicles__grid">
          {c.vehicleCatalogue.map((v) => {
            const art = artAssets[v.assetKey];
            return (
              <article className="vehicles__card" key={v.id}>
                <div className="vehicles__card-head">
                  <span className="mono vehicles__card-tag">{v.tag}</span>
                </div>

                <div className="vehicles__card-media">
                  <ArtworkPlate asset={art} variant="plate" onInspect={setInspectAsset} />
                </div>

                <h3 className="display vehicles__card-title">{v.title}</h3>
                <p className="vehicles__card-spec mono">{v.spec}</p>
                <p className="vehicles__card-desc">{v.description}</p>
              </article>
            );
          })}
        </div>
      </div>

      <AssetLightbox asset={inspectAsset} onClose={() => setInspectAsset(null)} />
    </section>
  );
}
