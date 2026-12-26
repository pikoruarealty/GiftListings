/** When the requirement questions are offered unasked (user brief, 2026-12-26). */
const AFTER_SECONDS = 60;
const AFTER_PROJECTS = 3;
/** Let the page settle first, even for someone who has seen three projects before. */
const SETTLE_SECONDS = 5;
const AGAIN_AFTER_DAYS = 30;

export function isTimeToOffer(
  seconds: number,
  projectsViewed: number,
  lastAskedAt: string | null,
  now = Date.now(),
): boolean {
  if (lastAskedAt && now - Date.parse(lastAskedAt) < AGAIN_AFTER_DAYS * 86_400_000) return false;
  return (
    seconds >= AFTER_SECONDS || (projectsViewed >= AFTER_PROJECTS && seconds >= SETTLE_SECONDS)
  );
}
