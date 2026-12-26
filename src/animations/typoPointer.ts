import { useEffect } from "react";

/**
 * V9 — INTERACTIVE TYPOGRAPHY (pointer-reactive titles)
 *
 * Fine-pointer devices only, and never under prefers-reduced-motion:
 *  - `.typo-tilt` elements (hero title, footer wordmark) tilt in
 *    perspective toward the pointer via --rx/--ry custom properties.
 *  - `.masthead__title` elements shift their drop-shadow sheen via
 *    --dx/--dy, so the dimensional extrusion appears to catch the light
 *    as the pointer crosses the title (no transform — GSAP owns those).
 *
 * Listeners are delegated per element with rAF-throttled writes, and all
 * state resets on pointerleave. Touch devices never get the listeners.
 */
export function useTypoPointer() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    const cleanups: Array<() => void> = [];

    const bind = (
      el: HTMLElement,
      apply: (nx: number, ny: number) => void,
      reset: () => void,
    ) => {
      let raf = 0;
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const nx = (e.clientX - r.left) / r.width - 0.5; // -0.5 .. 0.5
        const ny = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => apply(nx, ny));
      };
      const onLeave = () => {
        cancelAnimationFrame(raf);
        reset();
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        cancelAnimationFrame(raf);
      });
    };

    document.querySelectorAll<HTMLElement>(".typo-tilt").forEach((el) => {
      bind(
        el,
        (nx, ny) => {
          el.style.setProperty("--ry", `${(nx * 7).toFixed(2)}deg`);
          el.style.setProperty("--rx", `${(-ny * 6).toFixed(2)}deg`);
        },
        () => {
          el.style.setProperty("--rx", "0deg");
          el.style.setProperty("--ry", "0deg");
        },
      );
    });

    document.querySelectorAll<HTMLElement>(".masthead__title").forEach((el) => {
      bind(
        el,
        (nx, ny) => {
          el.style.setProperty("--dx", `${(nx * 10).toFixed(1)}px`);
          el.style.setProperty("--dy", `${(5 + ny * 8).toFixed(1)}px`);
        },
        () => {
          el.style.setProperty("--dx", "0px");
          el.style.setProperty("--dy", "5px");
        },
      );
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);
}
