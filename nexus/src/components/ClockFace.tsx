import type { State } from "@/lib/hedera";
import { DIAL_MINUTE, MEANING, countdown } from "@/lib/words";

const C = 100; // centre of the 200x200 dial
const point = (minute: number, r: number) => {
  const a = (minute / 60) * 2 * Math.PI;
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
};

/** A plain dial, minute hand only. It snaps between states: no animation, no glow. */
export function ClockFace({ state, relaxesAt, nowS }: { state: State; relaxesAt: number; nowS: number }) {
  const minute = DIAL_MINUTE[state];
  const hand = point(minute, 70);
  const time = minute === 60 ? "12:00" : `11:${minute}`;

  return (
    <figure className="clock" data-state={state} aria-label={`Doomsday Clock at ${time}: ${state}, ${MEANING[state]}`}>
      <svg viewBox="0 0 200 200" role="img" aria-hidden="true">
        <circle cx={C} cy={C} r={88} className="dial" />
        {Array.from({ length: 60 }, (_, m) => {
          const outer = point(m, 84);
          const inner = point(m, m % 5 === 0 ? 74 : 80);
          return <line key={m} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} className={m === 0 ? "tick twelve" : m % 5 === 0 ? "tick hour" : "tick"} />;
        })}
        <line x1={C} y1={C} x2={hand.x} y2={hand.y} className="hand" />
        <circle cx={C} cy={C} r={4} className="pivot" />
      </svg>
      <figcaption>
        <p className="time">
          {time} · <strong>{state.toUpperCase()}</strong>
        </p>
        <p className="meaning">{MEANING[state]}</p>
        {relaxesAt > 0 && <p className="relax">relaxes one step in {countdown(relaxesAt, nowS)}</p>}
      </figcaption>
    </figure>
  );
}
