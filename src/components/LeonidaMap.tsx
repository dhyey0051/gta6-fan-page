import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { siteContent } from "../config/siteContent";
import "./leonida-map.css";

/**
 * SECTION 01b — THE INTERACTIVE LEONIDA MAP (dark mode)
 *
 * An original pan/zoom map app built around the author-supplied Leonida
 * map artwork (public/art/leonida-map.webp, 860×1290). No map library:
 * the artwork rides on a CSS-transform stage — drag to pan, wheel/pinch
 * and on-screen buttons to zoom, and selecting a place (marker or list)
 * flies the stage to it and opens its dossier card.
 *
 * V6 expansion: the gazetteer now covers the named-place set a map like
 * gta6intel's is built around — all 6 regions plus named cities & towns,
 * landmarks, nightlife and story safehouses (34 places) — with category
 * filters, per-category counts, search, photo dossier cards and a
 * visited tracker (localStorage). Places whose own official still is
 * not published borrow their home region's official screenshot, and the
 * card credit says so. Gameplay-service markers (individual shops,
 * banks, collectibles) are deliberately NOT plotted: no responsible
 * source exists for their positions, and invented pins would be
 * fabrication. Marker positions are fan-placed approximations on the
 * artwork, labelled as such in the UI — not official cartography.
 */

const MAP_W = 860;
const MAP_H = 1290;

type PlaceCategory = "region" | "town" | "landmark" | "nightlife" | "story";

type Place = {
  id: string;
  name: string;
  tag: string;
  kind: "region" | "poi";
  category: PlaceCategory;
  x: number;
  y: number;
  blurb: string;
  facts: readonly string[];
  /** Official screenshot/artwork for the place (public/art/map/). */
  photo: string;
  photoAlt: string;
  photoCredit: string;
};

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  region: "REGION",
  town: "CITY / TOWN",
  landmark: "LANDMARK",
  nightlife: "NIGHTLIFE",
  story: "STORY & SAFEHOUSE",
};

/** Photo fields for a place that borrows its home region's official
    screenshot — credited as the region's still, never passed off as
    the place's own. */
function regionPhoto(regionId: string, regionName: string) {
  return {
    photo: `/art/map/map-${regionId}.webp`,
    photoAlt: `Official screenshot of the ${regionName} region — no official still of this place is published`,
    photoCredit: `OFFICIAL SCREENSHOT — ${regionName.toUpperCase()} · © ROCKSTAR GAMES`,
  };
}

const OWN_PHOTO_CREDIT = "OFFICIAL SCREENSHOT · © ROCKSTAR GAMES";

const REGION_POS: Record<string, { x: number; y: number }> = {
  "vice-city": { x: 0.43, y: 0.78 },
  "leonida-keys": { x: 0.24, y: 0.88 },
  grassrivers: { x: 0.3, y: 0.52 },
  ambrosia: { x: 0.58, y: 0.4 },
  "mount-kalaga": { x: 0.34, y: 0.2 },
  "port-gellhorn": { x: 0.17, y: 0.4 },
};

const POIS: Place[] = [
  /* ── Story & safehouses ─────────────────────────────────────────── */
  {
    id: "poi-brians-yard",
    name: "BRIAN'S BOAT YARD",
    tag: "LEONIDA KEYS · BRIAN HEDER",
    kind: "poi",
    category: "story",
    x: 0.29,
    y: 0.85,
    blurb:
      "Brian Heder's Keys boat yard — Jason's rent-free base, paid for in runs for the old-school smuggler himself.",
    facts: ["Jason's base", "Keys smuggling", "Brian Heder"],
    photo: "/art/map/map-poi-brian.webp",
    photoAlt: "Brian Heder at the wheel with Jason riding along — official screenshot",
    photoCredit: OWN_PHOTO_CREDIT,
  },
  {
    id: "poi-jasons-house",
    name: "JASON'S HOUSE",
    tag: "LEONIDA KEYS · SAFEHOUSE",
    kind: "poi",
    category: "story",
    x: 0.21,
    y: 0.87,
    blurb: "Jason's house in the Keys — the quiet end of the causeway he comes home to.",
    facts: ["Safehouse", "Jason Duval", "Fan-placed position"],
    ...regionPhoto("leonida-keys", "Leonida Keys"),
  },
  {
    id: "poi-starlet-motel",
    name: "STARLET MOTEL",
    tag: "PORT GELLHORN · SAFEHOUSE",
    kind: "poi",
    category: "story",
    x: 0.18,
    y: 0.43,
    blurb: "The Starlet Motel — a cheap Port Gellhorn stop where the story's second chapter checks in.",
    facts: ["Safehouse", "Port Gellhorn", "Fan-placed position"],
    ...regionPhoto("port-gellhorn", "Port Gellhorn"),
  },
  {
    id: "poi-lucias-apartment",
    name: "LUCIA'S APARTMENT",
    tag: "VICE CITY · SAFEHOUSE",
    kind: "poi",
    category: "story",
    x: 0.45,
    y: 0.69,
    blurb: "Lucia's Vice City apartment — her fresh-start base on the mainland side of the water.",
    facts: ["Safehouse", "Lucia Caminos", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  /* ── Nightlife ──────────────────────────────────────────────────── */
  {
    id: "poi-jack-of-hearts",
    name: "JACK OF HEARTS",
    tag: "VICE CITY · DRE'QUAN PRIEST",
    kind: "poi",
    category: "nightlife",
    x: 0.4,
    y: 0.73,
    blurb:
      "The club strip where Dre'Quan Priest hustles Only Raw Records toward legitimacy, under Boobie Ike's roof.",
    facts: ["Only Raw Records", "Boobie Ike's clubs", "Dre'Quan Priest"],
    photo: "/art/map/map-poi-jack-of-hearts.webp",
    photoAlt: "Inside the Jack of Hearts club with Real Dimez and Dre'Quan Priest — official screenshot",
    photoCredit: OWN_PHOTO_CREDIT,
  },
  {
    id: "poi-nine1nine",
    name: "NINE1NINE",
    tag: "VICE CITY · NIGHTCLUB",
    kind: "poi",
    category: "nightlife",
    x: 0.415,
    y: 0.705,
    blurb: "Nine1Nine — one of the city's dancer-card nightclubs, all neon and late nights.",
    facts: ["Nightclub", "Dancer cards", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  /* ── Landmarks ──────────────────────────────────────────────────── */
  {
    id: "poi-penitentiary",
    name: "LEONIDA PENITENTIARY",
    tag: "INLAND LEONIDA · LUCIA CAMINOS",
    kind: "poi",
    category: "landmark",
    x: 0.56,
    y: 0.47,
    blurb:
      "Where Lucia Caminos did her time before sheer luck walked her out — and where the smart-moves chapter of her life began.",
    facts: ["Lucia's sentence", "Fresh start", "Fan-placed position"],
    photo: "/art/map/map-poi-penitentiary.webp",
    photoAlt: "Lucia Caminos in Leonida Penitentiary orange, handcuffed — official screenshot",
    photoCredit: OWN_PHOTO_CREDIT,
  },
  {
    id: "poi-mount-kalaga-trail",
    name: "KALAGA BACKCOUNTRY",
    tag: "MOUNT KALAGA · THE CIRCLE",
    kind: "poi",
    category: "landmark",
    x: 0.4,
    y: 0.14,
    blurb:
      "Northern timber and creek beds above the park roads — hunting, fishing and off-road country at the state's wild edge.",
    facts: ["Backcountry trails", "Hunting & fishing", "Fan-placed position"],
    photo: "/art/map/map-poi-kalaga.webp",
    photoAlt: "A news helicopter over the green Mount Kalaga foothills — official screenshot",
    photoCredit: OWN_PHOTO_CREDIT,
  },
  {
    id: "poi-allied-crystal",
    name: "ALLIED CRYSTAL",
    tag: "AMBROSIA · SUGAR REFINERY",
    kind: "poi",
    category: "landmark",
    x: 0.6,
    y: 0.37,
    blurb: "The Allied Crystal sugar refinery — the industrial heart of Ambrosia and the town's biggest employer.",
    facts: ["Sugar refinery", "Ambrosia's industry", "Fan-placed position"],
    ...regionPhoto("ambrosia", "Ambrosia"),
  },
  {
    id: "poi-ambrosia-raceway",
    name: "AMBROSIA RACEWAY PARK",
    tag: "AMBROSIA · DEMOLITION RACING",
    kind: "poi",
    category: "landmark",
    x: 0.63,
    y: 0.33,
    blurb: "Ambrosia's raceway park — demolition races and stock cars in the heart of the state.",
    facts: ["Demolition races", "Stock cars", "Fan-placed position"],
    ...regionPhoto("ambrosia", "Ambrosia"),
  },
  {
    id: "poi-tisha-wocka",
    name: "TISHA-WOCKA FLEA MARKET",
    tag: "VICE CITY · BALSERO",
    kind: "poi",
    category: "landmark",
    x: 0.45,
    y: 0.74,
    blurb: "Vice City's sprawling flea market, famous across Leonida for counterfeit brand goods.",
    facts: ["Counterfeit brands", "Named by Rockstar", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-fleeca-field",
    name: "FLEECA FIELD",
    tag: "VICE CITY · ROCKRIDGE",
    kind: "poi",
    category: "landmark",
    x: 0.38,
    y: 0.76,
    blurb: "Vice City's baseball stadium in Rockridge — the home diamond of the city's ball club.",
    facts: ["Baseball stadium", "Rockridge", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-sahara-arena",
    name: "SAHARA ARENA",
    tag: "DOWNTOWN VICE CITY · BAYFRONT",
    kind: "poi",
    category: "landmark",
    x: 0.46,
    y: 0.76,
    blurb: "The downtown bayfront arena — the city's big-room stage for fights and shows.",
    facts: ["Bayfront arena", "Downtown", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-oceanarium",
    name: "VICE CITY OCEANARIUM",
    tag: "CATALAN KEY · MARINE PARK",
    kind: "poi",
    category: "landmark",
    x: 0.47,
    y: 0.84,
    blurb: "The marine park on Catalan Key, south of downtown — dolphins, tanks and tourists.",
    facts: ["Catalan Key", "Marine park", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-ocean-view-hotel",
    name: "OCEAN VIEW HOTEL",
    tag: "VICE BEACH · THE STRIP",
    kind: "poi",
    category: "landmark",
    x: 0.51,
    y: 0.78,
    blurb: "The Ocean View Hotel on the Vice Beach strip — a name with history in this city.",
    facts: ["Vice Beach strip", "Returning name", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-leaf-links",
    name: "LEAF LINKS",
    tag: "THE ISLANDS · GOLF",
    kind: "poi",
    category: "landmark",
    x: 0.52,
    y: 0.68,
    blurb: "The Leaf Links golf course on the islands north of the city — Leonida's manicured green escape.",
    facts: ["Golf course", "Island greens", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-vcia",
    name: "VCIA — VICE CITY INTL. AIRPORT",
    tag: "VICE CITY · WEST SIDE",
    kind: "poi",
    category: "landmark",
    x: 0.35,
    y: 0.8,
    blurb: "Vice City International Airport — the state's front door, west of downtown.",
    facts: ["International airport", "West Vice City", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-port-vice-city",
    name: "PORT VICE CITY",
    tag: "VICE CITY · CARGO PORT",
    kind: "poi",
    category: "landmark",
    x: 0.42,
    y: 0.83,
    blurb: "The cargo port Rockstar calls the cruise capital of the world — cranes, containers and cruise hulls.",
    facts: ["Cruise capital", "Cargo docks", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "poi-macalister-mine",
    name: "MACALISTER GOLD MINE",
    tag: "LUMMOX COUNTY · THE NORTH",
    kind: "poi",
    category: "landmark",
    x: 0.26,
    y: 0.3,
    blurb: "The MacAlister gold mine in Lummox County — old workings in the northern hills.",
    facts: ["Gold mine", "Lummox County", "Fan-placed position"],
    ...regionPhoto("mount-kalaga", "Mount Kalaga"),
  },
  {
    id: "poi-gellhorn-raceway",
    name: "GELLHORN INTL. RACEWAY",
    tag: "PORT GELLHORN · RACING",
    kind: "poi",
    category: "landmark",
    x: 0.19,
    y: 0.47,
    blurb: "Gellhorn International Raceway, south of the port — grandstands, garages and race weekends.",
    facts: ["Raceway", "Grandstands", "Fan-placed position"],
    ...regionPhoto("port-gellhorn", "Port Gellhorn"),
  },
  {
    id: "poi-thrillbilly",
    name: "THRILLBILLY MUD CLUB",
    tag: "KELLY COUNTY · MUD RACING",
    kind: "poi",
    category: "landmark",
    x: 0.42,
    y: 0.48,
    blurb: "The Thrillbilly Mud Club — trucks, mud and noise on the wetlands' edge.",
    facts: ["Mud club", "Kelly County", "Fan-placed position"],
    ...regionPhoto("grassrivers", "Grassrivers"),
  },
  {
    id: "poi-mile-zero",
    name: "MILE ZERO AIR STATION",
    tag: "LEONIDA KEYS · MILITARY",
    kind: "poi",
    category: "landmark",
    x: 0.16,
    y: 0.9,
    blurb: "The military air station at the Keys' southwestern end — tanks by the fence, jets on the strip.",
    facts: ["Military air base", "Southwest Keys", "Fan-placed position"],
    ...regionPhoto("leonida-keys", "Leonida Keys"),
  },
  /* ── Cities & towns ─────────────────────────────────────────────── */
  {
    id: "town-vice-beach",
    name: "VICE BEACH",
    tag: "VICE CITY · THE STRIP",
    kind: "poi",
    category: "town",
    x: 0.5,
    y: 0.8,
    blurb: "The neon beach strip across the causeway from downtown — hotels, boardwalk and shoreline towers.",
    facts: ["Ocean Beach strip", "Causeway to downtown", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
  {
    id: "town-waning-sands",
    name: "WANING SANDS",
    tag: "WEST COAST · LEONARD COUNTY",
    kind: "poi",
    category: "town",
    x: 0.13,
    y: 0.3,
    blurb: "A fading Gulf-coast town north of Port Gellhorn — bait shops and sun-bleached motels.",
    facts: ["Gulf coast", "Leonard County", "Fan-placed position"],
    ...regionPhoto("port-gellhorn", "Port Gellhorn"),
  },
  {
    id: "town-belville",
    name: "BELVILLE",
    tag: "SOUTH LEONIDA · KELLY COUNTY",
    kind: "poi",
    category: "town",
    x: 0.55,
    y: 0.62,
    blurb: "A small farming town on the southern edge of the Grassrivers wetlands.",
    facts: ["Kelly County", "Wetlands edge", "Fan-placed position"],
    ...regionPhoto("grassrivers", "Grassrivers"),
  },
  {
    id: "town-bonanza",
    name: "BONANZA",
    tag: "NORTHWEST · LUMMOX COUNTY",
    kind: "poi",
    category: "town",
    x: 0.22,
    y: 0.24,
    blurb: "A Lummox County crossroads town under the Kalaga foothills.",
    facts: ["Lummox County", "Foothills", "Fan-placed position"],
    ...regionPhoto("mount-kalaga", "Mount Kalaga"),
  },
  {
    id: "town-capri",
    name: "CAPRI",
    tag: "NORTH · KELLY COUNTY",
    kind: "poi",
    category: "town",
    x: 0.52,
    y: 0.22,
    blurb: "A northern town on the national park's eastern approaches, all backroads and local ritual.",
    facts: ["Kelly County", "Park gateway", "Fan-placed position"],
    ...regionPhoto("mount-kalaga", "Mount Kalaga"),
  },
  {
    id: "town-watson-bay",
    name: "WATSON BAY",
    tag: "EAST · MARIANA COUNTY",
    kind: "poi",
    category: "town",
    x: 0.78,
    y: 0.3,
    blurb: "A bay town on Leonida's Atlantic edge, out past the city lights in Mariana County.",
    facts: ["Mariana County", "Atlantic coast", "Fan-placed position"],
    ...regionPhoto("vice-city", "Vice City"),
  },
];

const CATEGORIES = [
  { id: "all", label: "ALL PLACES" },
  { id: "region", label: "REGIONS" },
  { id: "town", label: "CITIES & TOWNS" },
  { id: "landmark", label: "LANDMARKS" },
  { id: "nightlife", label: "NIGHTLIFE" },
  { id: "story", label: "STORY & SAFEHOUSES" },
] as const;

type Category = (typeof CATEGORIES)[number]["id"];

interface View {
  k: number; // scale multiplier over the fit scale
  tx: number;
  ty: number;
}

export function LeonidaMap({ onSelectRegion }: { onSelectRegion: (id: string) => void }) {
  const c = siteContent.welcome;
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef<number | null>(null);
  const dragMoved = useRef(false);

  const [fit, setFit] = useState(0.5);
  const [view, setView] = useState<View>({ k: 1, tx: 0, ty: 0 });
  const [flying, setFlying] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("vice-city");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");

  /* Visited tracker — the "tick it off as you go" pattern from the big
     community maps, kept in this browser only. */
  const [visited, setVisited] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("leonida-map-visited");
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem("leonida-map-visited", JSON.stringify(visited));
    } catch {
      /* private mode — the tracker simply does not persist */
    }
  }, [visited]);
  const toggleVisited = useCallback((id: string) => {
    setVisited((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  }, []);

  const places: Place[] = useMemo(() => {
    const regions: Place[] = c.locations.map((loc) => ({
      id: loc.id,
      name: loc.name,
      tag: loc.tag,
      kind: "region" as const,
      category: "region" as const,
      x: REGION_POS[loc.id]?.x ?? 0.5,
      y: REGION_POS[loc.id]?.y ?? 0.5,
      blurb: loc.blurb,
      facts: loc.facts,
      photo: `/art/map/map-${loc.id}.webp`,
      photoAlt: `Official screenshot — ${loc.name}, Leonida`,
      photoCredit: OWN_PHOTO_CREDIT,
    }));
    return [...regions, ...POIS];
  }, [c.locations]);

  const selected = places.find((p) => p.id === selectedId) ?? places[0];

  const countFor = useCallback(
    (cat: Category) => (cat === "all" ? places.length : places.filter((p) => p.category === cat).length),
    [places],
  );

  const inCategory = useCallback(
    (p: Place) => category === "all" || p.category === category,
    [category],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      if (!inCategory(p)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q) ||
        p.facts.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [places, query, inCategory]);

  const visiblePins = useMemo(() => places.filter(inCategory), [places, inCategory]);

  /* Fit scale: whole map visible inside the viewport. */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const measure = () => {
      const r = vp.getBoundingClientRect();
      setFit(Math.min(r.width / MAP_W, r.height / MAP_H));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  const clampView = useCallback((v: View): View => {
    const k = Math.min(5, Math.max(1, v.k));
    const maxT = 140 * k;
    return {
      k,
      tx: Math.min(maxT, Math.max(-maxT, v.tx)),
      ty: Math.min(maxT * 1.4, Math.max(-maxT * 1.4, v.ty)),
    };
  }, []);

  const flyTo = useCallback(
    (place: Place, zoomK = 2.3) => {
      setFlying(true);
      setView(
        clampView({
          k: zoomK,
          tx: (MAP_W / 2 - place.x * MAP_W) * fit * zoomK,
          ty: (MAP_H / 2 - place.y * MAP_H) * fit * zoomK,
        }),
      );
      window.setTimeout(() => setFlying(false), 950);
    },
    [clampView, fit],
  );

  const select = useCallback(
    (place: Place, fly = true) => {
      setSelectedId(place.id);
      if (place.kind === "region") onSelectRegion(place.id);
      if (fly) flyTo(place);
    },
    [flyTo, onSelectRegion],
  );

  const reset = useCallback(() => {
    setFlying(true);
    setView({ k: 1, tx: 0, ty: 0 });
    window.setTimeout(() => setFlying(false), 950);
  }, []);

  const zoomBy = (factor: number) => {
    setFlying(true);
    setView((v) => clampView({ ...v, k: v.k * factor }));
    window.setTimeout(() => setFlying(false), 450);
  };

  /* ── Pointer pan / pinch ─────────────────────────────────────────── */
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
    dragMoved.current = false;
    setFlying(false);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchDist.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const ratio = d / pinchDist.current;
      pinchDist.current = d;
      setView((v) => clampView({ ...v, k: v.k * ratio }));
      dragMoved.current = true;
      return;
    }
    if (Math.abs(dx) + Math.abs(dy) > 0) dragMoved.current = true;
    setView((v) => clampView({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = null;
  };

  const onWheel = (e: React.WheelEvent) => {
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setView((v) => clampView({ ...v, k: v.k * factor }));
  };

  const scale = fit * view.k;

  return (
    <div className="lmap frame" aria-label={c.mapAriaLabel}>
      {/* ── Sidebar: search + place list ─────────────────────────────── */}
      <aside className="lmap__side">
        <div className="lmap__side-head">
          <span className="lmap__side-title mono">PLACES OF LEONIDA</span>
          <span className="lmap__side-count mono">{filtered.length} / {places.length}</span>
        </div>
        <label className="lmap__search">
          <span className="visually-hidden">Search places</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, people, facts…"
          />
        </label>
        <div className="lmap__cats" role="group" aria-label="Filter places by category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`lmap__cat mono${category === cat.id ? " is-active" : ""}`}
              onClick={() => setCategory(cat.id)}
              aria-pressed={category === cat.id}
            >
              {cat.label} · {countFor(cat.id)}
            </button>
          ))}
        </div>
        <p className="lmap__visited-line mono" aria-live="polite">
          VISITED {visited.length} / {places.length} — TICK PLACES OFF IN THEIR DOSSIER CARD
        </p>
        <ul className="lmap__list">
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={`lmap__item${p.id === selectedId ? " is-active" : ""}${visited.includes(p.id) ? " is-visited" : ""}`}
                onClick={() => select(p)}
                aria-pressed={p.id === selectedId}
              >
                <span className={`lmap__item-dot lmap__item-dot--${p.kind}`} aria-hidden="true" />
                <span className="lmap__item-text">
                  <span className="lmap__item-name">
                    {p.name}
                    {visited.includes(p.id) ? (
                      <span className="lmap__item-check" aria-label="visited"> ✓</span>
                    ) : null}
                  </span>
                  <span className="lmap__item-tag mono">{p.tag}</span>
                </span>
                <span className="lmap__item-go mono" aria-hidden="true">→</span>
              </button>
            </li>
          ))}
          {filtered.length === 0 ? (
            <li className="lmap__empty mono">No places match that search.</li>
          ) : null}
        </ul>
        <p className="lmap__side-note mono">
          Markers are fan-placed approximations on the author-supplied map artwork — not official
          cartography.
        </p>
      </aside>

      {/* ── Stage ────────────────────────────────────────────────────── */}
      <div
        className="lmap__viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onWheel={onWheel}
        role="application"
        aria-label="Interactive Leonida map. Drag to pan, scroll to zoom, or choose a place from the list."
      >
        <div
          className={`lmap__stage${flying ? " is-flying" : ""}`}
          style={{
            transform: `translate(-50%, -50%) translate(${view.tx}px, ${view.ty}px) scale(${scale})`,
          }}
        >
          <img
            className="lmap__img"
            src="/art/leonida-map.webp"
            width={MAP_W}
            height={MAP_H}
            alt="Leonida map artwork — black landmass, white road network, pale shoreline glow, slate-teal sea"
            draggable={false}
          />
          {visiblePins.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`lmap__pin lmap__pin--${p.kind}${p.id === selectedId ? " is-active" : ""}${visited.includes(p.id) ? " is-visited" : ""}`}
              style={{
                left: `${p.x * 100}%`,
                top: `${p.y * 100}%`,
                transform: `translate(-50%, -100%) scale(${(1 / scale).toFixed(3)})`,
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (!dragMoved.current) select(p, false);
              }}
              aria-label={`${p.name} — show its dossier card`}
              aria-pressed={p.id === selectedId}
            >
              <span className="lmap__pin-dot" aria-hidden="true" />
              <span className="lmap__pin-label">{p.name}</span>
            </button>
          ))}
        </div>

        {/* zoom controls */}
        <div className="lmap__controls">
          <button type="button" onClick={() => zoomBy(1.35)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => zoomBy(0.74)} aria-label="Zoom out">−</button>
          <button type="button" className="lmap__reset mono" onClick={reset}>
            {c.resetViewLabel}
          </button>
        </div>
        <span className="lmap__zoom mono" aria-hidden="true">
          {Math.round(view.k * 100)}%
        </span>

        {/* info card — photo, tagline, full facts */}
        <div className="lmap__card" key={selected.id} aria-live="polite">
          <div className="lmap__card-photo">
            <img src={selected.photo} alt={selected.photoAlt} loading="lazy" decoding="async" />
            <span className="lmap__card-credit mono">{selected.photoCredit}</span>
          </div>
          <div className="lmap__card-body">
            <div className="lmap__card-top">
              <span className="lmap__card-tag mono">{selected.tag}</span>
              <span className="lmap__card-kind mono">{CATEGORY_LABEL[selected.category]}</span>
            </div>
            <h3 className="lmap__card-name display">{selected.name}</h3>
            <p className="lmap__card-blurb">{selected.blurb}</p>
            <ul className="lmap__card-facts">
              {selected.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="lmap__card-coords mono">
              FAN-PLACED · {Math.round(selected.x * 100)}% E · {Math.round(selected.y * 100)}% S
              ON THE ARCHIVE MAP
            </p>
            <button
              type="button"
              className={`lmap__card-visited mono${visited.includes(selected.id) ? " is-on" : ""}`}
              onClick={() => toggleVisited(selected.id)}
              aria-pressed={visited.includes(selected.id)}
            >
              {visited.includes(selected.id) ? "✓ VISITED — TAP TO UNDO" : "MARK AS VISITED"}
            </button>
          </div>
        </div>

        <p className="lmap__hint mono">{c.mapHint}</p>
      </div>
    </div>
  );
}
