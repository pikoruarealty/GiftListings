import { describe, expect, it } from 'vitest';
import { cleanSource, deviceOf, isAutomated, readBrowsingEvent, screenOf } from './browsing';
import { nextVisit } from './track';

const ID = '11111111-2222-3333-4444-555555555555';

describe('screenOf', () => {
  it.each([
    ['/', 'home', null],
    ['/listings?q=office', 'listings', null],
    ['/projects/regalia', 'project', 'regalia'],
    ['/projects/regalia/gallery', 'gallery', 'regalia'],
    ['/projects/regalia/units', 'project_units', 'regalia'],
    ['/projects/regalia/view/brochure', 'file', 'regalia'],
    ['/guide/ask', 'assistant', null],
    ['/guide/sez-and-dta', 'guide', 'sez-and-dta'],
    ['/calculators', 'calculator', null],
    ['/calculators/emi', 'calculator', 'emi'],
    ['/blocks', 'map', null],
  ])('%s is %s', (path, screen, item) => {
    expect(screenOf(path)).toEqual({ screen, item });
  });

  it('leaves behind the secret in an alert or follow link', () => {
    expect(screenOf(`/alerts/${ID}`)).toEqual({ screen: 'alerts', item: null });
    expect(screenOf(`/follow/${ID}`)).toEqual({ screen: 'follow', item: null });
    expect(screenOf(`/somewhere-new/${ID}`)).toEqual({ screen: 'other', item: null });
  });
});

describe('readBrowsingEvent', () => {
  const sent = { visitor: ID, visit: ID, name: 'view', screen: 'project', item: 'regalia' };

  it('keeps only the named fields', () => {
    expect(readBrowsingEvent({ ...sent, phone: '+919876543210' })).toEqual({
      ...sent,
      source: null,
    });
  });

  it.each([
    ['no ids', { ...sent, visitor: 'me' }],
    ['a request sent, which only the server records', { ...sent, name: 'sent' }],
    ['an unknown screen', { ...sent, screen: 'admin' }],
    ['nothing', null],
  ])('refuses %s', (_, body) => {
    expect(readBrowsingEvent(body)).toBeNull();
  });

  it('drops an item that is not a short name', () => {
    expect(readBrowsingEvent({ ...sent, item: 'call Ravi 98765' })?.item).toBeNull();
  });

  it('cuts a source down and refuses one holding a number', () => {
    expect(cleanSource(' Facebook Ads! ')).toBe('facebook-ads');
    expect(cleanSource('ravi_9876543210')).toBeNull();
  });
});

describe('who is counted', () => {
  it('leaves out crawlers and tells phones from computers', () => {
    expect(isAutomated(null)).toBe(true);
    expect(isAutomated('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isAutomated('Mozilla/5.0 (Windows NT 10.0) Chrome/140')).toBe(false);
    expect(deviceOf('Mozilla/5.0 (Linux; Android 15) Mobile')).toBe('phone');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0)')).toBe('computer');
  });

  it('starts a new visit after half an hour of nothing, under the same browser', () => {
    let n = 0;
    const id = () => `id${++n}`;
    const first = nextVisit(null, 0, id);
    const soon = nextVisit(first, 29 * 60_000, id);
    const later = nextVisit(soon, 60 * 60_000, id);
    expect(soon.visit).toBe(first.visit);
    expect(later.visit).not.toBe(first.visit);
    expect(later.visitor).toBe(first.visitor);
  });
});
