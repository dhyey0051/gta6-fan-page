import { siteContent } from "../config/siteContent";
import { Reveal } from "./Reveal";
import { SplitLines } from "./SplitLines";

/**
 * OPENING STATEMENT — the big breathing beat between the hero and the
 * state explorer, in the spirit of the fan-site openings the contributor admires:
 * a measured statement set huge, then the welcome. Original copy from
 * siteContent (hero.statement*), set in the archive's own type system.
 */
export function OpeningStatement() {
  const c = siteContent.hero;
  return (
    <section className="statement" aria-label={c.statementSecond}>
      <div className="wrap statement__inner">
        <Reveal>
          <p className="statement__kicker mono">{c.statementKicker}</p>
        </Reveal>
        <SplitLines
          as="h2"
          className="display statement__lines"
          lines={c.statementLines}
        />
        <Reveal delay={120}>
          <p className="statement__second display">{c.statementSecond}</p>
        </Reveal>
        <Reveal delay={200}>
          <p className="statement__body prose">{c.statementBody}</p>
        </Reveal>
      </div>
    </section>
  );
}
