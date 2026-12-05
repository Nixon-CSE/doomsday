/** What one soak poll saw, and the pass rule for a whole soak (soak.ts). Pure, so it's tested. */

export type Endpoint = "herald" | "attester";

export interface Poll {
  at: string;
  endpoint: Endpoint;
  /** HTTP status, or 0 when the request didn't complete (DNS, TLS, timeout). */
  status: number;
  ms: number;
  healthy: boolean;
  /** Why it wasn't healthy, or what it said when it was (the Clock state, for the attester). */
  note: string;
}

export interface EndpointSummary {
  polls: number;
  healthy: number;
  slowestMs: number;
  medianMs: number;
}

export function summarise(polls: readonly Poll[], endpoint: Endpoint): EndpointSummary {
  const mine = polls.filter((p) => p.endpoint === endpoint);
  const ms = mine.map((p) => p.ms).sort((a, b) => a - b);
  return {
    polls: mine.length,
    healthy: mine.filter((p) => p.healthy).length,
    slowestMs: ms.at(-1) ?? 0,
    medianMs: ms[Math.floor((ms.length - 1) / 2)] ?? 0,
  };
}

/** A soak passes only if every planned poll ran and every one was healthy, on both endpoints. */
export function passed(polls: readonly Poll[], planned: number): boolean {
  return (["herald", "attester"] as const).every((e) => {
    const s = summarise(polls, e);
    return s.polls === planned && s.healthy === planned;
  });
}
