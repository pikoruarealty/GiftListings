/**
 * Safeguards for the regulator refresh (`docs/production-readiness.md`, "GujRERA
 * fetch"): the endpoints are not a documented API, so they change without notice.
 * When several checks in a row fail, the worker stops asking for the rest of that
 * run, so a broken or blocked endpoint is not hammered, and the operator is
 * alerted once.
 *
 * Counting consecutive failures (a success resets it) means one odd project does
 * not trip it, while a regulator outage does within a few requests.
 */
export const DEFAULT_FAILURE_THRESHOLD = 3;

export interface FailureBreaker {
  /** Record one finished check; true when the breaker has just tripped. */
  record(outcome: string): boolean;
  readonly tripped: boolean;
  reset(): void;
}

export const createFailureBreaker = (
  threshold: number = DEFAULT_FAILURE_THRESHOLD,
): FailureBreaker => {
  let consecutive = 0;
  let tripped = false;
  return {
    record(outcome) {
      if (outcome !== 'failed') {
        consecutive = 0;
        return false;
      }
      consecutive += 1;
      if (!tripped && consecutive >= threshold) {
        tripped = true;
        return true;
      }
      return false;
    },
    get tripped() {
      return tripped;
    },
    reset() {
      consecutive = 0;
      tripped = false;
    },
  };
};

/** The operator's kill switch: set in the environment, or a file that exists. */
export const isReraPaused = (
  fileExists: (path: string) => boolean,
  env: NodeJS.ProcessEnv = process.env,
): boolean =>
  env.RERA_WORKER_PAUSED === 'true' || fileExists(env.RERA_PAUSE_FILE || '/data/rera.pause');
