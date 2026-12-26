import { useEffect, useMemo, useState } from "react";
import { siteContent } from "../config/siteContent";
import { WORLD_DOTS } from "../config/worldDots";
import { SectionHeading } from "./SectionHeading";
import { Reveal } from "./Reveal";
import "./player-count.css";

/**
 * SECTION 06 — PLAYER COUNT (ESTIMATE, NOT LIVE DATA)
 *
 * PlayStation and Xbox do not publish live GTA VI player counts. This
 * section is an original estimation model in the spirit of fan trackers:
 *
 *   players(now) = OWNERSHIP_BASE × dayFactor(date) × hourCurve(UTC hour)
 *
 * OWNERSHIP_BASE is a launch-era ownership figure; hourCurve peaks around
 * 21:00 and dips in working hours; dayFactor lifts weekends. Every day is
 * seeded by its date (mulberry32), so a given day always renders the same
 * numbers, and the "live" figure only breathes ±0.4% on a slow tick.
 * Everything is labelled ESTIMATE in the UI, with the method printed.
 */

const OWNERSHIP_BASE = 26_400_000; // launch-era owners in the model
const PEAK_SHARE = 0.31; // share of owners online at the daily peak

function seedFromDate(d: Date): number {
  const key = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  let h = key ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 0..1 shape of a day: quiet working hours, busiest about 9 pm. */
function hourCurve(hourFloat: number): number {
  const peak = Math.exp(-Math.pow(hourFloat - 21, 2) / (2 * 3.4 * 3.4));
  const morning = 0.16 * Math.exp(-Math.pow(hourFloat - 8, 2) / (2 * 2.6 * 2.6));
  const lateNight = 0.22 * Math.exp(-Math.pow(hourFloat - 1.2, 2) / (2 * 1.8 * 1.8));
  return Math.min(1, 0.14 + peak + morning + lateNight) / 1.36;
}

function dayFactor(d: Date): number {
  const dow = d.getDay();
  const weekend = dow === 0 || dow === 6 ? 1.22 : dow === 5 ? 1.1 : 1.0;
  const rng = mulberry32(seedFromDate(d));
  return weekend * (0.94 + rng() * 0.12);
}

function dailyPeak(d: Date): number {
  return Math.round(OWNERSHIP_BASE * PEAK_SHARE * dayFactor(d));
}

function estimateNow(now: Date): number {
  const hourFloat = now.getHours() + now.getMinutes() / 60;
  return Math.round(dailyPeak(now) * hourCurve(hourFloat));
}

const CITIES: { name: string; population: string; consolesPer100: number; share: number }[] = [
  { name: "London", population: "About 14.8 million people", consolesPer100: 18, share: 0.052 },
  { name: "Sydney", population: "About 5.5 million people", consolesPer100: 14, share: 0.041 },
  { name: "Melbourne", population: "About 5.3 million people", consolesPer100: 14, share: 0.038 },
  { name: "Paris", population: "About 12.3 million people", consolesPer100: 12, share: 0.036 },
  { name: "New York", population: "About 19.5 million people", consolesPer100: 14, share: 0.033 },
  { name: "Hong Kong", population: "About 7.5 million people", consolesPer100: 12, share: 0.031 },
  { name: "Singapore", population: "About 6 million people", consolesPer100: 8, share: 0.021 },
  { name: "Los Angeles", population: "About 12.8 million people", consolesPer100: 14, share: 0.017 },
  { name: "Miami", population: "About 6.2 million people", consolesPer100: 14, share: 0.012 },
  { name: "Toronto", population: "About 7.1 million people", consolesPer100: 11, share: 0.011 },
];

/** Real-world coordinates for every city in the model's table above. */
const CITY_GEO: Record<string, { lat: number; lon: number }> = {
  London: { lat: 51.5, lon: -0.13 },
  Sydney: { lat: -33.87, lon: 151.21 },
  Melbourne: { lat: -37.81, lon: 144.96 },
  Paris: { lat: 48.85, lon: 2.35 },
  "New York": { lat: 40.71, lon: -74.01 },
  "Hong Kong": { lat: 22.32, lon: 114.17 },
  Singapore: { lat: 1.35, lon: 103.82 },
  "Los Angeles": { lat: 34.05, lon: -118.24 },
  Miami: { lat: 25.76, lon: -80.19 },
  Toronto: { lat: 43.65, lon: -79.38 },
};

/**
 * V9 — community-presence points: major cities worldwide where fans are
 * playing, shown as small laser-light points on the map. PRESENCE ONLY —
 * no player figures are attached to these (the model's numbers stay with
 * the ten table cities above), under the section's ESTIMATE framing.
 */
const PRESENCE_CITIES: { name: string; lat: number; lon: number }[] = [
  // Europe
  { name: "Berlin", lat: 52.52, lon: 13.4 },
  { name: "Madrid", lat: 40.42, lon: -3.7 },
  { name: "Rome", lat: 41.9, lon: 12.5 },
  { name: "Amsterdam", lat: 52.37, lon: 4.9 },
  { name: "Stockholm", lat: 59.33, lon: 18.07 },
  { name: "Warsaw", lat: 52.23, lon: 21.01 },
  { name: "Istanbul", lat: 41.01, lon: 28.98 },
  { name: "Moscow", lat: 55.76, lon: 37.62 },
  { name: "Lisbon", lat: 38.72, lon: -9.14 },
  { name: "Dublin", lat: 53.35, lon: -6.26 },
  { name: "Vienna", lat: 48.21, lon: 16.37 },
  { name: "Prague", lat: 50.08, lon: 14.44 },
  { name: "Athens", lat: 37.98, lon: 23.73 },
  { name: "Oslo", lat: 59.91, lon: 10.75 },
  { name: "Copenhagen", lat: 55.68, lon: 12.57 },
  { name: "Helsinki", lat: 60.17, lon: 24.94 },
  // Asia
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
  { name: "Seoul", lat: 37.57, lon: 126.98 },
  { name: "Beijing", lat: 39.9, lon: 116.4 },
  { name: "Shanghai", lat: 31.23, lon: 121.47 },
  { name: "Osaka", lat: 34.69, lon: 135.5 },
  { name: "Taipei", lat: 25.03, lon: 121.57 },
  { name: "Mumbai", lat: 19.08, lon: 72.88 },
  { name: "Delhi", lat: 28.61, lon: 77.21 },
  { name: "Karachi", lat: 24.86, lon: 67.0 },
  { name: "Dhaka", lat: 23.81, lon: 90.41 },
  { name: "Bangkok", lat: 13.76, lon: 100.5 },
  { name: "Jakarta", lat: -6.21, lon: 106.85 },
  { name: "Manila", lat: 14.6, lon: 120.98 },
  { name: "Kuala Lumpur", lat: 3.14, lon: 101.69 },
  { name: "Dubai", lat: 25.2, lon: 55.27 },
  { name: "Riyadh", lat: 24.71, lon: 46.68 },
  { name: "Tehran", lat: 35.69, lon: 51.39 },
  // Africa
  { name: "Lagos", lat: 6.52, lon: 3.37 },
  { name: "Cairo", lat: 30.04, lon: 31.24 },
  { name: "Johannesburg", lat: -26.2, lon: 28.05 },
  { name: "Nairobi", lat: -1.29, lon: 36.82 },
  { name: "Casablanca", lat: 33.57, lon: -7.59 },
  { name: "Accra", lat: 5.6, lon: -0.19 },
  // Americas
  { name: "Chicago", lat: 41.88, lon: -87.63 },
  { name: "Houston", lat: 29.76, lon: -95.37 },
  { name: "Vancouver", lat: 49.28, lon: -123.12 },
  { name: "Montreal", lat: 45.5, lon: -73.57 },
  { name: "Mexico City", lat: 19.43, lon: -99.13 },
  { name: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Buenos Aires", lat: -34.6, lon: -58.38 },
  { name: "Bogotá", lat: 4.71, lon: -74.07 },
  { name: "Santiago", lat: -33.45, lon: -70.67 },
  { name: "Lima", lat: -12.05, lon: -77.04 },
  // Oceania
  { name: "Auckland", lat: -36.85, lon: 174.76 },
  { name: "Perth", lat: -31.95, lon: 115.86 },
  { name: "Brisbane", lat: -27.47, lon: 153.03 },
];

/** Equirectangular projection matching worldDots.ts (viewBox 1000×400, lat +84..−60). */
function project(lat: number, lon: number): [number, number] {
  return [((lon + 180) / 360) * 1000, ((84 - lat) / 144) * 400];
}

/**
 * The estimate, drawn on a world map: a dot-matrix landmass sampled from
 * public-domain Natural Earth polygons (see config/worldDots.ts), with a
 * glowing marker on each city in the model's table — sized by that city's
 * estimated players right now, pulsing gently (static under
 * prefers-reduced-motion). It is a visualisation OF THE ESTIMATE, framed
 * by the section's ESTIMATE — NOT LIVE DATA labelling.
 */
function WorldMap({ current }: { current: number }) {
  const c = siteContent.players;
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <Reveal className="players__map panel">
      <div className="players__map-head">
        <h3 className="label">{c.mapHeading}</h3>
        <span className="players__estimate chip">ESTIMATE — NOT LIVE DATA</span>
      </div>
      <svg
        className="players__map-svg"
        viewBox="0 0 1000 400"
        role="img"
        aria-label="World map showing the estimated player counts for the ten cities in the model's table, plus small laser-light points marking fan communities in major cities worldwide (presence only, no figures). This is an estimate visualisation, not live data."
      >
        <g className="players__map-land" aria-hidden="true">
          {WORLD_DOTS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.7} />
          ))}
        </g>
        <g className="players__map-presence" aria-hidden="true">
          {PRESENCE_CITIES.map((city, i) => {
            const [x, y] = project(city.lat, city.lon);
            const cyan = i % 3 === 2;
            return (
              <g key={city.name} className="players__laser">
                <title>{`${city.name} — fan community presence (no count)`}</title>
                <circle
                  className="players__laser-halo"
                  cx={x}
                  cy={y}
                  r={3.4}
                  fill={cyan ? "#7ee6ff" : "#ff8fb0"}
                />
                <circle
                  className={`players__laser-dot${cyan ? " is-cyan" : ""}`}
                  cx={x}
                  cy={y}
                  r={1.45}
                  style={{ animationDelay: `${(i % 12) * 0.35}s` }}
                />
                <circle className="players__laser-core" cx={x} cy={y} r={0.55} />
              </g>
            );
          })}
        </g>
        {CITIES.map((city) => {
          const geo = CITY_GEO[city.name];
          if (!geo) return null;
          const [x, y] = project(geo.lat, geo.lon);
          const estimate = Math.round(current * city.share);
          const r = 4 + city.share * 115;
          const label = `${city.name} — est. ${fmt(estimate)} playing`;
          return (
            <g
              key={city.name}
              className="players__map-city"
              tabIndex={0}
              role="img"
              aria-label={label}
            >
              <title>{label}</title>
              {!reduced ? (
                <circle className="players__map-pulse" cx={x} cy={y} r={r} />
              ) : null}
              <circle className="players__map-dot" cx={x} cy={y} r={r} />
              <circle className="players__map-core" cx={x} cy={y} r={1.9} />
              <text
                className="players__map-label"
                x={x}
                y={y - r - 7}
                textAnchor="middle"
              >
                {city.name} · {fmt(estimate)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="players__note mono">{c.mapCaption}</p>
    </Reveal>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");

function useAnimatedNumber(target: number, duration = 1400): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setShown(target);
      return;
    }
    const from = shown;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return shown;
}

export function PlayerCount() {
  const c = siteContent.players;
  const [now, setNow] = useState(() => new Date());
  const [breath, setBreath] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => {
      setNow(new Date());
      setBreath((b) => b + 1);
    }, 20000);
    return () => window.clearInterval(t);
  }, []);

  const model = useMemo(() => {
    const today = new Date();
    const peak24 = dailyPeak(today);
    const days: { date: Date; peak: number }[] = [];
    let allTime = 0;
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const peak = dailyPeak(d);
      days.push({ date: d, peak });
      allTime = Math.max(allTime, peak);
    }
    // Launch day (19 Nov 2026) was the model's biggest day.
    const launch = new Date(2026, 10, 19);
    allTime = Math.max(allTime, Math.round(dailyPeak(launch) * 1.18));
    const base = estimateNow(now);
    const wobble = 1 + Math.sin(breath * 1.7) * 0.004;
    return { current: Math.round(base * wobble), peak24, allTime, days };
  }, [now, breath]);

  const shownCurrent = useAnimatedNumber(model.current);

  return (
    <section className="section players" id="players" aria-labelledby="players-title">
      <div className="wrap">
        <SectionHeading
          id="players-title"
          index={c.index}
          kicker={c.kicker}
          headingLines={c.headingLines}
          aside={<p>{c.lead}</p>}
        />

        <Reveal className="players__hero panel">
          <span className="players__estimate chip">ESTIMATE — NOT LIVE DATA</span>
          <p className="players__now-label mono">{c.estimateLabel}</p>
          <p className="players__now numeric" aria-live="off">
            {fmt(shownCurrent)}
          </p>
          <div className="players__peaks">
            <div className="players__peak">
              <span className="players__peak-value numeric">{fmt(model.peak24)}</span>
              <span className="players__peak-label mono">{c.peak24Label}</span>
            </div>
            <div className="players__peak">
              <span className="players__peak-value numeric">{fmt(model.allTime)}</span>
              <span className="players__peak-label mono">{c.peakAllLabel}</span>
            </div>
          </div>
        </Reveal>

        <WorldMap current={model.current} />

        <div className="players__grid">
          <Reveal className="players__cities panel">
            <h3 className="label">{c.citiesHeading}</h3>
            <ol className="players__city-list">
              {CITIES.map((city, i) => (
                <li key={city.name} className="players__city">
                  <span className="players__city-rank mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="players__city-main">
                    <span className="players__city-name">{city.name}</span>
                    <span className="players__city-meta mono">
                      {city.population} · About {city.consolesPer100} PS5 and Xbox Series consoles
                      per 100 people there · Quiet in working hours, busiest about 9 pm
                    </span>
                  </span>
                  <span className="players__city-count numeric">
                    {fmt(Math.round(model.current * city.share))}
                  </span>
                </li>
              ))}
            </ol>
            <p className="players__note mono">{c.citiesNote}</p>
          </Reveal>

          <Reveal className="players__table panel" delay={90}>
            <h3 className="label">{c.tableHeading}</h3>
            <table>
              <thead>
                <tr>
                  <th scope="col">{c.tableDay}</th>
                  <th scope="col">{c.tablePeak}</th>
                </tr>
              </thead>
              <tbody>
                {model.days
                  .slice()
                  .reverse()
                  .map(({ date, peak }) => (
                    <tr key={date.toDateString()}>
                      <td>
                        {date.toLocaleDateString("en-GB", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                      <td className="numeric">{fmt(peak)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Reveal>
        </div>

        <Reveal className="players__how">
          <h3 className="h-sub">{c.howHeading}</h3>
          <p className="prose">{c.howBody}</p>
          <p className="players__disclaimer mono">{c.disclaimer}</p>
        </Reveal>
      </div>
    </section>
  );
}
