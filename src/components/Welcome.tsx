import { useState } from "react";
import { siteContent } from "../config/siteContent";
import { SectionHeading } from "./SectionHeading";
import { Reveal } from "./Reveal";
import { LeonidaMap } from "./LeonidaMap";
import type { QualityTier } from "../config/sceneConfig";
import "./welcome.css";

/**
 * SECTION 01 — WELCOME TO LEONIDA & THE INTERACTIVE MAP
 *
 * V3: the section is now built around the interactive dark-mode Leonida
 * map (LeonidaMap) — pan, zoom, fly-to markers, searchable place list and
 * dossier cards, all on the author-supplied map artwork. The deskewed
 * postcard-photo grid from V2 was removed at the author's request (the
 * extracted photographs were too low quality). Locations live on through
 * the map plus the region dossier below: tabs, confirmed blurb and facts
 * for each of the six regions, exactly as written in siteContent.
 */
export function Welcome({
  tier: _tier,
  reducedMotion: _reducedMotion,
  webgl: _webgl,
}: {
  tier: QualityTier;
  reducedMotion: boolean;
  webgl: boolean;
}) {
  const c = siteContent.welcome;
  const [activeId, setActiveId] = useState<string>(c.locations[0].id);
  const active = c.locations.find((l) => l.id === activeId) ?? c.locations[0];

  return (
    <section className="section welcome" id="welcome" aria-labelledby="welcome-title">
      <div className="wrap">
        <SectionHeading
          id="welcome-title"
          index={c.index}
          kicker={c.kicker}
          headingLines={c.headingLines}
          aside={<p>{c.lead}</p>}
        />

        <LeonidaMap onSelectRegion={setActiveId} />

        <div className="welcome__grid">
          {/* ── Region tabs + intro column ─────────────────────────────── */}
          <div className="welcome__map-col">
            <div className="welcome__tabs" role="tablist" aria-label={c.selectLabel}>
              {c.locations.map((loc, i) => (
                <button
                  key={loc.id}
                  type="button"
                  role="tab"
                  id={`tab-${loc.id}`}
                  aria-selected={loc.id === activeId}
                  aria-controls={`panel-${loc.id}`}
                  tabIndex={loc.id === activeId ? 0 : -1}
                  className={`welcome__tab${loc.id === activeId ? " is-active" : ""}`}
                  style={{ "--region-accent": loc.accent } as React.CSSProperties}
                  onClick={() => setActiveId(loc.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                    e.preventDefault();
                    const dir = e.key === "ArrowRight" ? 1 : -1;
                    const next = c.locations[(i + dir + c.locations.length) % c.locations.length];
                    setActiveId(next.id);
                    document.getElementById(`tab-${next.id}`)?.focus();
                  }}
                >
                  <span className="welcome__tab-num mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="welcome__tab-name">{loc.name}</span>
                </button>
              ))}
            </div>

            <div className="welcome__intro">
              <h3 className="h-sub">{c.introTitle}</h3>
              <p className="prose prose--tight">{c.introBody}</p>
              <p className="welcome__disclaimer">{c.disclaimer}</p>
            </div>
          </div>

          {/* ── Region dossier (text — no low-quality photos) ──────────── */}
          <div className="welcome__dossier">
            <div
              className={`welcome__panel panel welcome__panel--${active.rhythm}`}
              role="tabpanel"
              id={`panel-${active.id}`}
              aria-labelledby={`tab-${active.id}`}
              style={{ "--region-accent": active.accent } as React.CSSProperties}
              key={active.id}
            >
              <div className="welcome__panel-top">
                <span className="chip welcome__region-chip">{active.tag}</span>
                <span className="welcome__panel-mark mono" aria-hidden="true">
                  {String(c.locations.indexOf(active) + 1).padStart(2, "0")} /{" "}
                  {String(c.locations.length).padStart(2, "0")}
                </span>
              </div>

              <h3 className="welcome__panel-name display">{active.name}</h3>
              <p className="welcome__panel-blurb">{active.blurb}</p>

              <div className="welcome__facts">
                <span className="label">{c.factsLabel}</span>
                <ul>
                  {active.facts.map((f) => (
                    <li key={f}>
                      <span className="welcome__fact-dot" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* ── Closing editorial band ───────────────────────────────────── */}
        <Reveal className="welcome__closing" loose>
          <div className="welcome__closing-head">
            <h3 className="display display--lg">{c.closingTitle}</h3>
          </div>
          <div className="welcome__closing-body">
            <p className="prose">{c.closingBody}</p>
            <p className="welcome__palette-note mono">{c.paletteNote}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
