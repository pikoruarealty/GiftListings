import { afterEach, describe, expect, it, vi } from 'vitest';
import { journeyTimes } from './travel-times';

const to = { lat: 23.15, lng: 72.68 };
const answer = (sources: number) =>
  Response.json({
    code: 'Ok',
    durations: Array.from({ length: sources }, (_, i) => [i === 1 ? null : 600]),
    distances: Array.from({ length: sources }, (_, i) => [i === 1 ? null : 4_200]),
  });

afterEach(() => vi.unstubAllGlobals());

describe('journeyTimes', () => {
  it('asks once, answers in order and remembers', async () => {
    const fetch = vi.fn<(url: string) => Promise<Response>>(async () => answer(2));
    vi.stubGlobal('fetch', fetch);
    const from = [
      { lat: 23.161, lng: 72.681 },
      { lat: 23.162, lng: 72.682 },
    ];
    const first = await journeyTimes(from, to, 'drive');
    expect(first).toEqual([{ minutes: 10, distanceKm: 4.2 }, null]);
    expect(await journeyTimes(from, to, 'drive')).toEqual(first);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toContain('sources=0;1&destinations=2');
  });

  it('says nothing rather than half an answer', async () => {
    vi.stubGlobal('fetch', async () => new Response('busy', { status: 429 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await journeyTimes([{ lat: 23.17, lng: 72.69 }], to, 'walk')).toBeNull();
  });
});
