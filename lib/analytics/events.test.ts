import { describe, expect, it } from 'vitest';
import { cleanSource, deviceOf, isAutomated, linkAction, readEvent, screenOf } from './events';
import { createMeter, IDLE_MS } from './meter';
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

describe('readEvent', () => {
  const sent = { visitor: ID, visit: ID, name: 'view', screen: 'project', item: 'regalia' };

  it('keeps only the named fields', () => {
    expect(readEvent({ ...sent, phone: '+919876543210' })).toEqual({
      ...sent,
      action: null,
      seconds: null,
      source: null,
    });
  });

  it.each([
    ['no ids', { ...sent, visitor: 'me' }],
    ['a request sent, which only the server records', { ...sent, name: 'sent' }],
    ['an unknown screen', { ...sent, screen: 'admin' }],
    ['nothing', null],
  ])('refuses %s', (_, body) => {
    expect(readEvent(body)).toBeNull();
  });

  it('drops an item that is not a short name', () => {
    expect(readEvent({ ...sent, item: 'call Ravi 98765' })?.item).toBeNull();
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

describe('time and taps', () => {
  const sent = { visitor: ID, visit: ID, screen: 'project', item: 'regalia' };

  it('keeps time only as whole seconds, capped, and only on a time event', () => {
    expect(readEvent({ ...sent, name: 'time', seconds: 12.4 })?.seconds).toBe(12);
    expect(readEvent({ ...sent, name: 'time', seconds: 999_999 })?.seconds).toBe(1800);
    expect(readEvent({ ...sent, name: 'time', seconds: 0 })).toBeNull();
    expect(readEvent({ ...sent, name: 'view', seconds: 50 })?.seconds).toBeNull();
  });

  it('takes only actions from the list, so no words get through', () => {
    expect(readEvent({ ...sent, name: 'click', action: 'save' })?.action).toBe('save');
    expect(readEvent({ ...sent, name: 'click', action: '3 bhk near me' })?.action).toBeNull();
    expect(linkAction('/projects/regalia/gallery')).toBe('gallery');
    expect(linkAction('/legal/privacy')).toBe('link');
  });

  it('stops counting a page left untouched, and counts nothing while hidden', () => {
    const idle = createMeter(0);
    expect(idle.take(10 * IDLE_MS)).toBe(IDLE_MS / 1000);

    const used = createMeter(0);
    used.input(50_000);
    used.hide(70_000);
    used.show(500_000);
    expect(used.take(510_000)).toBe(80);
    expect(used.take(510_000)).toBe(0);
  });
});
