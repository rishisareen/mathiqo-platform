import { describe, expect, it } from 'vitest';
import { Frac, gcd, lcm, parseFrac } from '@mathiqo/core';

describe('gcd/lcm', () => {
  it('computes gcd', () => {
    expect(gcd(6, 10)).toBe(2);
    expect(gcd(7, 5)).toBe(1);
    expect(gcd(0, 5)).toBe(5);
  });
  it('computes lcm', () => {
    expect(lcm(6, 10)).toBe(30);
    expect(lcm(2, 3)).toBe(6);
  });
});

describe('Frac', () => {
  it('adds via lcm and simplifies', () => {
    const r = new Frac(1, 2).add(new Frac(1, 3));
    expect(r.toString()).toBe('5/6');
    expect(new Frac(1, 6).add(new Frac(1, 10)).toString()).toBe('8/30');
    expect(new Frac(1, 6).add(new Frac(1, 10)).simplify().toString()).toBe('4/15');
  });
  it('preserves unsimplified form', () => {
    const f = new Frac(10, 12);
    expect(f.toString()).toBe('10/12');
    expect(f.isLowestForm()).toBe(false);
    expect(f.eqValue(new Frac(5, 6))).toBe(true);
    expect(f.sameForm(new Frac(5, 6))).toBe(false);
  });
  it('rejects zero denominators', () => {
    expect(() => new Frac(1, 0)).toThrow();
  });
});

describe('parseFrac', () => {
  it('parses fractions and integers', () => {
    expect(parseFrac('5/6')?.toString()).toBe('5/6');
    expect(parseFrac(' 10 / 12 ')?.toString()).toBe('10/12');
    expect(parseFrac('2')?.toString()).toBe('2');
  });
  it('rejects junk', () => {
    expect(parseFrac('five sixths')).toBeNull();
    expect(parseFrac('1/0')).toBeNull();
    expect(parseFrac('')).toBeNull();
  });
});
