// Exact rational arithmetic. A Frac preserves the numerator/denominator it was
// built with (10/12 stays 10/12) because the design distinguishes unsimplified
// forms — MISC.FRAC.NO-SIMPLIFY's distractor IS the unsimplified answer (§2.2).

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

export class Frac {
  readonly n: number;
  readonly d: number;

  constructor(n: number, d: number) {
    if (d === 0 || !Number.isInteger(n) || !Number.isInteger(d)) {
      throw new Error(`invalid fraction ${n}/${d}`);
    }
    if (d < 0) {
      n = -n;
      d = -d;
    }
    this.n = n;
    this.d = d;
  }

  simplify(): Frac {
    const g = gcd(this.n, this.d) || 1;
    return new Frac(this.n / g, this.d / g);
  }

  isLowestForm(): boolean {
    return gcd(this.n, this.d) === 1;
  }

  add(o: Frac): Frac {
    const L = lcm(this.d, o.d);
    return new Frac(this.n * (L / this.d) + o.n * (L / o.d), L);
  }

  /** Value equality: 10/12 eq 5/6. */
  eqValue(o: Frac): boolean {
    return this.n * o.d === o.n * this.d;
  }

  /** Form equality: 10/12 NOT sameForm 5/6. */
  sameForm(o: Frac): boolean {
    return this.n === o.n && this.d === o.d;
  }

  ltValue(o: Frac): boolean {
    return this.n * o.d < o.n * this.d;
  }

  valueOf(): number {
    return this.n / this.d;
  }

  toString(): string {
    return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`;
  }
}

/** Parse "5/6", " 5 / 6 ", "2" → Frac; anything else → null. */
export function parseFrac(input: string): Frac | null {
  const m = input.trim().match(/^(-?\d{1,4})\s*(?:\/\s*(-?\d{1,4}))?$/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const d = m[2] !== undefined ? parseInt(m[2], 10) : 1;
  if (d === 0) return null;
  return new Frac(n, d);
}
