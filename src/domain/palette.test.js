import { describe, expect, it } from 'vitest';
import { CATEGORY_HUES, OTHER_LABEL, categoryStyle, slotOf, styleSlices } from './palette.js';

const names = Array.from({ length: 18 }, (_, i) => `C${i}`);

describe('slotOf', () => {
  it('gives each category its position in the list', () => {
    expect(slotOf('C0', names)).toBe(0);
    expect(slotOf('C15', names)).toBe(15);
  });

  it('returns -1 past the sixteenth slot or for unknown names', () => {
    expect(slotOf('C16', names)).toBe(-1);
    expect(slotOf('Unknown', names)).toBe(-1);
  });
});

describe('categoryStyle', () => {
  it('uses solid colors for the first eight categories', () => {
    expect(categoryStyle(1)).toMatchObject({ fill: CATEGORY_HUES[1], swatch: CATEGORY_HUES[1], dash: undefined });
  });

  it('uses the same colors with stripes from the ninth on', () => {
    const style = categoryStyle(8);
    expect(style.stroke).toBe(CATEGORY_HUES[0]);
    expect(style.fill).toBe('url(#mybudget-hatch-0)');
    expect(style.dash).toBeDefined();
  });
});

describe('styleSlices', () => {
  it('keeps every category up to the sixteenth as its own slice', () => {
    const rows = [
      { name: 'C12', value: 40 },
      { name: 'C0', value: 20 },
    ];
    const out = styleSlices(rows, names);
    expect(out.map((s) => s.name)).toEqual(['C12', 'C0']);
    expect(out[0].fill).toBe('url(#mybudget-hatch-4)');
  });

  it('folds only the categories past the sixteenth into one slice at the end', () => {
    const rows = [
      { name: 'C0', value: 100 },
      { name: 'C16', value: 30 },
      { name: 'C17', value: 10.1 },
    ];
    const out = styleSlices(rows, names);
    expect(out).toHaveLength(2);
    expect(out[1]).toMatchObject({ name: OTHER_LABEL, value: 40.1 });
    expect(out[1].parts).toEqual([
      { name: 'C16', value: 30 },
      { name: 'C17', value: 10.1 },
    ]);
  });

  it('uses the color chosen by the user, even past the sixteenth slot', () => {
    const rows = [{ name: 'C17', value: 10 }];
    const out = styleSlices(rows, names, { C17: '#123456' });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: 'C17', fill: '#123456', swatch: '#123456' });
  });

  it('adds no Other slice when everything fits', () => {
    expect(styleSlices([{ name: 'C0', value: 5 }], names)).toHaveLength(1);
  });
});
