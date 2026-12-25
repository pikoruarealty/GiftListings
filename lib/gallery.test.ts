import { describe, expect, it } from 'vitest';
import type { MediaItem } from '@/data/types';
import { galleryCaption, galleryGroups, PHOTO_SECTIONS, sectionOf } from './gallery';

function item(id: string, patch: Partial<MediaItem>): MediaItem {
  return {
    id,
    projectId: 'p',
    towerId: null,
    configurationId: null,
    kind: 'photo',
    category: null,
    url: `/${id}.jpg`,
    title: id,
    altText: id,
    sort: 1,
    accessTier: 'open',
    isArtistImpression: false,
    capturedOn: null,
    width: 1200,
    height: 800,
    ...patch,
  };
}

describe('galleryGroups', () => {
  it('groups photos by category and keeps plans apart, after them', () => {
    const groups = galleryGroups([
      item('plan', { kind: 'floor_plan' }),
      item('lobby', { category: 'interiors' }),
      item('front', { category: 'elevation' }),
      item('master', { kind: 'master_plan', category: 'site_plan' }),
    ]);
    expect(groups.map((g) => [g.label, g.isPlan])).toEqual([
      ['Exterior', false],
      ['Interiors', false],
      ['Master plan', true],
      ['Floor plans', true],
    ]);
  });

  it('never loses a photo with an unknown category, and never shows gated files', () => {
    const groups = galleryGroups([
      item('view', { category: 'skyline' }),
      item('price', { kind: 'price_sheet', url: null, accessTier: 'otp' }),
      item('hidden', { category: 'interiors', url: null, accessTier: 'otp' }),
    ]);
    expect(groups.map((g) => g.id)).toEqual(['more-photos']);
    expect(groups[0]!.items.map((m) => m.id)).toEqual(['view']);
  });
});

describe('photo sections', () => {
  it('has a section of its own for the lobby', () => {
    expect(galleryGroups([item('desk', { category: 'lobby' })]).map((g) => g.label)).toEqual([
      'Lobby',
    ]);
  });

  it('puts every section it offers somewhere other than More photos', () => {
    for (const { value, label } of PHOTO_SECTIONS) {
      expect(galleryGroups([item(value, { category: value })])[0]!.label).toBe(label);
    }
  });

  it('reads an aerial view or an entrance as Exterior', () => {
    expect(sectionOf('aerial')).toBe('elevation');
    expect(sectionOf(null)).toBeNull();
  });
});

describe('galleryCaption', () => {
  it('says when a picture is an artist impression', () => {
    expect(galleryCaption(item('Front', { isArtistImpression: true }))).toBe(
      'Front · Artist impression',
    );
  });
});
