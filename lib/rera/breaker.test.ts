import { describe, expect, it } from 'vitest';
import { createFailureBreaker, isReraPaused } from './breaker';

describe('the regulator failure breaker', () => {
  it('trips once after the threshold of consecutive failures', () => {
    const breaker = createFailureBreaker(3);
    expect(breaker.record('failed')).toBe(false);
    expect(breaker.record('failed')).toBe(false);
    expect(breaker.record('failed')).toBe(true);
    expect(breaker.tripped).toBe(true);
    // Already tripped: no second alert.
    expect(breaker.record('failed')).toBe(false);
  });

  it('is reset by a success, so one odd project does not trip it', () => {
    const breaker = createFailureBreaker(3);
    breaker.record('failed');
    breaker.record('failed');
    breaker.record('unchanged');
    expect(breaker.record('failed')).toBe(false);
    expect(breaker.tripped).toBe(false);
  });

  it('can be reset for the next run', () => {
    const breaker = createFailureBreaker(1);
    breaker.record('failed');
    breaker.reset();
    expect(breaker.tripped).toBe(false);
  });
});

describe('the kill switch', () => {
  const env = (over: Record<string, string>) => over as unknown as NodeJS.ProcessEnv;
  it('pauses on the environment flag or on a pause file', () => {
    expect(isReraPaused(() => false, env({}))).toBe(false);
    expect(isReraPaused(() => false, env({ RERA_WORKER_PAUSED: 'true' }))).toBe(true);
    expect(isReraPaused((p) => p === '/data/rera.pause', env({}))).toBe(true);
    expect(isReraPaused((p) => p === '/x/stop', env({ RERA_PAUSE_FILE: '/x/stop' }))).toBe(true);
  });
});
