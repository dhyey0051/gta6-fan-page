import { useEffect, useRef, useState } from "react";
import { siteContent } from "../config/siteContent";
import "./ending.css";

/**
 * THE ENDING TRANSITION (V6, reworked V7 — scroll-scrubbed & reversible)
 *
 * the archive's closing sequence: as the reader scrolls into the last stretch
 * of the page, Jason & Lucia's bonnet scene (source 75…1541.mp4,
 * 0.0s–2.3s, screen-recording chrome cropped out, fading to black as
 * the lid shuts) plays full-bleed — but the playback is DRIVEN BY THE
 * SCROLL, not by a timer:
 *
 *   · Scroll down → the video scrubs forward; they shut the bonnet.
 *   · The moment the bonnet shuts, the credits (the footer's tagline,
 *     Back to top, the LEONIDA wordmark) rise OUT OF the video frame
 *     itself as an overlay — not from a block below it.
 *   · Scroll back up → everything reverses: the credits sink away and
 *     the video scrubs BACKWARDS until they are holding the bonnet
 *     open again.
 *
 * Implementation: a tall section (340vh) with a sticky stage; a rAF
 * loop converts scroll progress into TWO exponentially-smoothed
 * progress values (V9 — the V7 build mapped raw scroll too tightly,
 * which read as junky stepping): a UI value (τ≈110ms) driving the
 * caption and the eased credits rise, and a slower video value
 * (τ≈175ms) whose target time is quantised to 1/60s and seeked with
 * an in-flight guard — a new seek is only issued when the video is
 * not already seeking (or the target has moved >0.15s past the
 * in-flight one), so seek storms can never stack up and judder.
 * When progress first reaches the end, "leonida:ending-revealed"
 * fires so the real Footer below is revealed by the time the reader
 * arrives; the Footer keeps its own fallbacks so it can never stay
 * hidden.
 *
 * Under prefers-reduced-motion there is no scrubbing and no gating: a
 * still frame stands in the strip, the credits are simply shown, and
 * the event fires immediately.
 */
export const ENDING_EVENT = "leonida:ending-revealed";

/** Scroll-progress landmarks (fractions of the section's runway). */
const P_VIDEO_END = 0.7; // bonnet fully shut by 70% of the runway
const P_CREDITS_IN = 0.74; // credits start rising as the lid shuts
const P_CREDITS_FULL = 0.92; // …and are fully in by 92%

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function Ending({ reducedMotion }: { reducedMotion: boolean }) {
  const wrapRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const creditsRef = useRef<HTMLDivElement | null>(null);
  const [done, setDone] = useState(false);
  const firedRef = useRef(false);

  const fire = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    setDone(true);
    window.dispatchEvent(new CustomEvent(ENDING_EVENT));
  };

  /* Reduced motion: no gate — reveal the footer straight away. */
  useEffect(() => {
    if (reducedMotion) fire();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  /* Scroll-scrubbed playback: scroll position drives the video and the
     credits overlay, in both directions. */
  useEffect(() => {
    if (reducedMotion) return;
    const el = wrapRef.current;
    const video = videoRef.current;
    if (!el || !video) return;

    let raf = 0;
    let smoothP = 0; // smoothed runway progress for UI (caption/credits)
    let smoothV = 0; // smoothed video progress (0..1) — glides behind P
    let seekTarget = -1; // last target handed to the video element
    let lastTs = 0;

    const progress = () => {
      const rect = el.getBoundingClientRect();
      const runway = rect.height - window.innerHeight;
      if (runway <= 0) return rect.top <= 0 ? 1 : 0;
      return clamp01(-rect.top / runway);
    };

    /* Exponential damping, frame-rate independent: returns the blend
       factor for a time constant τ (ms). Larger τ = more glide. */
    const damp = (tau: number, dt: number) => 1 - Math.exp(-dt / tau);

    const apply = (ts: number) => {
      const rect = el.getBoundingClientRect();
      const dt = lastTs ? Math.min(100, ts - lastTs) : 16.7;
      lastTs = ts;

      /* Idle skip: the ending is nowhere near the viewport — do no
         work beyond keeping the loop alive. */
      if (rect.bottom < -300 || rect.top > window.innerHeight + 300) {
        raf = requestAnimationFrame(apply);
        return;
      }

      const p = progress();

      /* Two smoothing stages. The UI value settles in ~½s; the video
         value trails it slightly (τ≈175ms, ~2.5× looser than V7's
         per-frame 0.78 retention), so wheel notches and trackpad
         noise are absorbed instead of passed to the playhead. */
      smoothP += (p - smoothP) * damp(110, dt);
      if (Math.abs(p - smoothP) < 0.0004) smoothP = p;
      const targetV = clamp01(smoothP / P_VIDEO_END);
      smoothV += (targetV - smoothV) * damp(175, dt);
      if (Math.abs(targetV - smoothV) < 0.0004) smoothV = targetV;

      /* Video seek — coalesced. The target is quantised to 1/60s
         (half a source frame at 30fps, so no double-frame holds).
         While a seek is in flight we hold the newest target instead
         of queueing another; an in-flight seek is only interrupted
         when the target has run >0.15s ahead of it. When idle, any
         drift ≥0.01s is corrected, so the playhead never visibly
         steps. Reversal uses the exact same path — symmetric. */
      const dur = video.duration;
      if (dur && Number.isFinite(dur)) {
        const t = Math.min(dur - 0.02, Math.max(0, smoothV * dur));
        const qt = Math.round(t * 60) / 60;
        const drift = Math.abs(video.currentTime - qt);
        const interrupt = Math.abs(qt - seekTarget) > 0.15;
        if (drift >= 0.01 && qt !== seekTarget && (!video.seeking || interrupt)) {
          seekTarget = qt;
          try {
            video.currentTime = qt;
          } catch {
            /* seeking before metadata — next frame retries */
          }
        }
      }

      /* Caption bows out as the scene gets going (smoothed). */
      const cap = captionRef.current;
      if (cap) {
        cap.style.opacity = String(0.85 * (1 - clamp01(smoothP / 0.22)));
      }

      /* Credits rise out of the frame once the bonnet shuts — driven
         by the SMOOTHED progress through an ease-in-out cubic, so
         the rise starts and lands softly instead of tracking raw
         scroll notch-for-notch; a whisper of scale sells the settle. */
      const rawCp = clamp01((smoothP - P_CREDITS_IN) / (P_CREDITS_FULL - P_CREDITS_IN));
      const cp =
        rawCp < 0.5 ? 4 * rawCp * rawCp * rawCp : 1 - Math.pow(-2 * rawCp + 2, 3) / 2;
      const credits = creditsRef.current;
      if (credits) {
        credits.style.opacity = String(cp);
        credits.style.transform = `translateY(${((1 - cp) * 34).toFixed(1)}px) scale(${(0.985 + cp * 0.015).toFixed(4)})`;
        credits.style.pointerEvents = cp > 0.6 ? "auto" : "none";
        credits.setAttribute("aria-hidden", cp < 0.6 ? "true" : "false");
      }

      /* Footer reveal signal at the very end of the runway. */
      if (p >= 0.97) {
        fire();
      } else if (p < 0.5) {
        firedRef.current = false;
        setDone(false);
      }

      raf = requestAnimationFrame(apply);
    };
    raf = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fc = siteContent.footer;

  return (
    <section
      className="ending"
      ref={wrapRef}
      aria-label="Closing video — Jason and Lucia close the car bonnet"
    >
      <div className="ending__sticky">
        {reducedMotion ? (
          <img
            className="ending__video"
            src="/video/ending-poster.jpg"
            alt="Jason and Lucia closing the car bonnet under Leonida palms"
          />
        ) : (
          <video
            className="ending__video"
            ref={videoRef}
            src="/video/ending-bonnet.mp4"
            poster="/video/ending-poster.jpg"
            muted
            playsInline
            preload="auto"
            aria-label="Jason and Lucia closing the car bonnet under Leonida palms"
          />
        )}

        <div className="ending__caption" ref={captionRef} aria-hidden="true">
          <span className="mono">ONE LAST LOOK</span>
          <span className="ending__caption-rule" />
          <span className="mono">LEONIDA · MMXXVI</span>
        </div>

        {/* The credits emerge from the video itself as the bonnet shuts
            (and sink back into it when the reader scrolls up). */}
        <div
          className={`ending__credits${reducedMotion || done ? " is-in" : ""}`}
          ref={creditsRef}
        >
          <span className="mono ending__credits-kicker">THE CREDITS</span>
          <p className="ending__credits-tagline">{fc.tagline}</p>
          <span className="ending__credits-rule" aria-hidden="true" />
          <p className="display ending__credits-mark">{fc.wordmark}</p>
          <button type="button" className="ending__credits-top" onClick={backToTop}>
            <span>{fc.backToTopLabel}</span>
            <span aria-hidden="true"> ↑</span>
          </button>
        </div>
      </div>
    </section>
  );
}
