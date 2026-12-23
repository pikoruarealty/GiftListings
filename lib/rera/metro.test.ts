import { describe, expect, it } from 'vitest';
import { metroCityOf } from './metro';

describe('the city buyers search by', () => {
  it("is Ahmedabad for a project in Gandhinagar district on the city's edge (Shantigram)", () => {
    expect(metroCityOf('Gandhinagar', { lat: 23.115, lng: 72.54 })).toBe('Ahmedabad');
    expect(metroCityOf('Ahmedabad', { lat: 23.03, lng: 72.51 })).toBe('Ahmedabad');
  });

  it("is Gandhinagar for the capital's own centre", () => {
    expect(metroCityOf('Gandhinagar', { lat: 23.22, lng: 72.64 })).toBe('Gandhinagar');
  });

  it('suggests nothing it cannot be sure of', () => {
    expect(metroCityOf('Gandhinagar', null)).toBeNull();
    expect(metroCityOf('Surat', { lat: 21.17, lng: 72.83 })).toBeNull();
    expect(metroCityOf('Ahmedabad', { lat: 22.3, lng: 73.18 })).toBeNull();
    expect(metroCityOf('Ahmedabad', null)).toBe('Ahmedabad');
  });
});
