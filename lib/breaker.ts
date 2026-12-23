/**
 * A small circuit breaker: after `threshold` consecutive failures it stops
 * calling the primary provider for `cooldown` ms, then lets one request test it.
 */
export type BreakerState = "closed" | "open" | "half-open";

export interface Breaker {
  state: BreakerState;
  failures: number;
  openedAt: number;
}

export interface Outcome {
  breaker: Breaker;
  /** Who answered the request. */
  answeredBy: "primary" | "fallback";
  /** Whether the primary was called at all. */
  triedPrimary: boolean;
}

export const newBreaker = (): Breaker => ({
  state: "closed",
  failures: 0,
  openedAt: 0,
});

/** Moves an open breaker to half-open once its cooldown has passed. */
export function tick(b: Breaker, now: number, cooldown: number): Breaker {
  return b.state === "open" && now - b.openedAt >= cooldown
    ? { ...b, state: "half-open" }
    : b;
}

export function request(
  current: Breaker,
  primaryUp: boolean,
  now: number,
  { threshold, cooldown }: { threshold: number; cooldown: number }
): Outcome {
  const b = tick(current, now, cooldown);
  if (b.state === "open")
    return { breaker: b, answeredBy: "fallback", triedPrimary: false };
  if (primaryUp)
    return { breaker: newBreaker(), answeredBy: "primary", triedPrimary: true };

  const failures = b.failures + 1;
  const trips = b.state === "half-open" || failures >= threshold;
  return {
    breaker: trips
      ? { state: "open", failures, openedAt: now }
      : { ...b, failures },
    answeredBy: "fallback",
    triedPrimary: true,
  };
}
