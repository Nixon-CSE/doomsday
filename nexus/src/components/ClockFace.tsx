import type { State } from "@/lib/hedera";
import { DIAL_MINUTE } from "@/lib/words";

const C = 50; // centre of the 100x100 dial
const point = (minute: number, r: number) => {
  const a = (minute / 60) * 2 * Math.PI;
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
};

/** The Clock as a dial, minute hand only: the distance to 12 is the state (docs/UX.md). */
export function ClockFace({ state }: { state: State }) {
  const hand = point(DIAL_MINUTE[state], 34);
  return (
    <svg className="dial" data-state={state} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <circle cx={C} cy={C} r={46} className="dial-ring" />
      {Array.from({ length: 12 }, (_, h) => {
        const outer = point(h * 5, 43);
        const inner = point(h * 5, h === 0 ? 33 : 38);
        return <line key={h} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} className={h === 0 ? "dial-tick twelve" : "dial-tick"} />;
      })}
      <line x1={C} y1={C} x2={hand.x} y2={hand.y} className="dial-hand" />
      <circle cx={C} cy={C} r={2.6} className="dial-pivot" />
    </svg>
  );
}
