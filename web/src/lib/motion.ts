/** Timing shared by the game flow and the animated scenes. */

/** How long a struck ball is in the air. Matches the `flight-*` keyframes in app.css. */
export const FLIGHT_MS = 720;

export function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Wait for an animation to play out; resolves at once when the player prefers reduced motion. */
export function animationPause(ms: number): Promise<void> {
  return reducedMotion() ? Promise.resolve() : new Promise((done) => setTimeout(done, ms));
}
