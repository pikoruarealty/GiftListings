import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn keeps our type scale', () => {
  it('does not drop text-label-lg when a colour class is present', () => {
    expect(cn('text-label-lg', 'text-primary')).toBe('text-label-lg text-primary');
    expect(cn('text-title-md text-on-surface', 'text-primary')).toBe('text-title-md text-primary');
  });
  it('still lets a later size replace an earlier one', () => {
    expect(cn('text-body-md', 'text-title-lg')).toBe('text-title-lg');
  });
});

describe('cn knows our named spacing', () => {
  // Without this, both classes survive and CSS order, not the caller, decides which applies.
  it('lets a later padding or gap replace a named one', () => {
    expect(cn('gap-sm', 'gap-0')).toBe('gap-0');
    expect(cn('px-lg', 'px-sm')).toBe('px-sm');
    expect(cn('py-sm', 'py-0')).toBe('py-0');
  });
});
