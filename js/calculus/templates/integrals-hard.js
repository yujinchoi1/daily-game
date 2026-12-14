// Integral templates, hard level: integration by parts, harder substitutions,
// partial fractions and inverse trig.
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, exp, ln, lnabs, arcsin, arctan, sqrt, tex } from '../expr.js';

const cf = (p, q) => { const f = frac(p, q); return f.n === 1 && f.d === 1 ? '' : tex(f); };

export default [
  {
    id: 'i-parts-x-exp',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 5);
      const e = exp(mul(a, x));
      // ∫ x e^{ax} dx = (x/a) e^{ax} − (1/a²) e^{ax}
      const answer = sub(mul(frac(1, a), x, e), mul(frac(1, a * a), e));
      return {
        f: mul(x, e),
        answer,
        wrong: [
          { expr: add(mul(frac(1, a), x, e), mul(frac(1, a * a), e)), mistake: 'Sign error: the second term is subtracted in integration by parts.' },
          { expr: sub(mul(frac(1, a), x, e), mul(frac(1, a), e)), mistake: `The second integral $\\int \\frac{1}{${a}}e^{${a}x}\\,dx$ brings another factor of $\\frac{1}{${a}}$.` },
          { expr: sub(mul(x, e), e), mistake: `Integrating $e^{${a}x}$ gives $\\frac{1}{${a}}e^{${a}x}$; the factor $\\frac{1}{${a}}$ is missing.` },
          { expr: mul(frac(1, 2 * a), pow(x, 2), e), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts.' },
          { expr: mul(frac(1, a), x, e), mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
        ],
        steps: [
          `Integrate by parts with $u = x$ and $\\frac{dv}{dx} = e^{${a}x}$, so $\\frac{du}{dx} = 1$ and $v = \\frac{1}{${a}}e^{${a}x}$.`,
          `$\\int u\\,\\frac{dv}{dx}\\,dx = uv - \\int v\\,\\frac{du}{dx}\\,dx$`,
          `$= ${tex(mul(frac(1, a), x, e))} - \\int \\frac{1}{${a}}e^{${a}x}\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x cos(ax) dx
  {
    id: 'i-parts-x-cos',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 6);
      const c = cos(mul(a, x));
      const s = sin(mul(a, x));
      // ∫ x cos(ax) dx = (x/a) sin(ax) + (1/a²) cos(ax)
      const answer = add(mul(frac(1, a), x, s), mul(frac(1, a * a), c));
      return {
        f: mul(x, c),
        answer,
        wrong: [
          { expr: sub(mul(frac(1, a), x, s), mul(frac(1, a * a), c)), mistake: `Sign error: the remaining integral is $-\\int \\frac{1}{${a}}\\sin(${a}x)\\,dx$, which equals $+\\frac{1}{${a * a}}\\cos(${a}x)$, so the term is added.` },
          { expr: add(mul(frac(1, a), x, s), mul(frac(1, a), c)), mistake: `The second integral brings another factor of $\\frac{1}{${a}}$, so the cosine term has $\\frac{1}{${a * a}}$.` },
          { expr: add(mul(x, s), mul(frac(1, a), c)), mistake: `Integrating $\\cos(${a}x)$ gives $\\frac{1}{${a}}\\sin(${a}x)$; the factor $\\frac{1}{${a}}$ is missing from the first term.` },
          { expr: mul(frac(1, a), x, s), mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
          { expr: mul(frac(1, 2 * a), pow(x, 2), s), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts.' },
        ],
        steps: [
          `Integrate by parts with $u = x$ and $\\frac{dv}{dx} = \\cos(${a}x)$, so $\\frac{du}{dx} = 1$ and $v = \\frac{1}{${a}}\\sin(${a}x)$.`,
          '$\\int u\\,\\frac{dv}{dx}\\,dx = uv - \\int v\\,\\frac{du}{dx}\\,dx$',
          `$= ${tex(mul(frac(1, a), x, s))} - \\int \\frac{1}{${a}}\\sin(${a}x)\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x sin(ax) dx
  {
    id: 'i-parts-x-sin',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 6);
      const c = cos(mul(a, x));
      const s = sin(mul(a, x));
      // ∫ x sin(ax) dx = −(x/a) cos(ax) + (1/a²) sin(ax)
      const answer = add(mul(frac(-1, a), x, c), mul(frac(1, a * a), s));
      return {
        f: mul(x, s),
        answer,
        wrong: [
          { expr: add(mul(frac(1, a), x, c), mul(frac(1, a * a), s)), mistake: `Sign error: integrating $\\sin(${a}x)$ gives $-\\frac{1}{${a}}\\cos(${a}x)$, with a minus sign.` },
          { expr: sub(mul(frac(-1, a), x, c), mul(frac(1, a * a), s)), mistake: `Sign error: the remaining integral is $-\\int \\left(-\\frac{1}{${a}}\\cos(${a}x)\\right)dx$, which gives a plus sign.` },
          { expr: add(mul(frac(-1, a), x, c), mul(frac(1, a), s)), mistake: `The second integral brings another factor of $\\frac{1}{${a}}$, so the sine term has $\\frac{1}{${a * a}}$.` },
          { expr: mul(frac(-1, a), x, c), mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
          { expr: mul(frac(-1, 2 * a), pow(x, 2), c), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts.' },
        ],
        steps: [
          `Integrate by parts with $u = x$ and $\\frac{dv}{dx} = \\sin(${a}x)$, so $\\frac{du}{dx} = 1$ and $v = -\\frac{1}{${a}}\\cos(${a}x)$.`,
          '$\\int u\\,\\frac{dv}{dx}\\,dx = uv - \\int v\\,\\frac{du}{dx}\\,dx$',
          `$= ${tex(mul(frac(-1, a), x, c))} + \\int \\frac{1}{${a}}\\cos(${a}x)\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ ln(ax) dx
  {
    id: 'i-parts-ln',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 9);
      const L = ln(mul(a, x));
      const answer = sub(mul(x, L), x);
      return {
        f: L,
        answer,
        wrong: [
          { expr: add(mul(x, L), x), mistake: 'Sign error: the remaining integral $\\int 1\\,dx = x$ is subtracted.' },
          { expr: mul(x, L), mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
          { expr: sub(mul(x, L), mul(a, x)), mistake: `$\\frac{d}{dx}\\ln(${a}x) = \\frac{1}{x}$, so $v\\,\\frac{du}{dx} = x\\cdot\\frac{1}{x} = 1$, with no extra factor of $${a}$.` },
          { expr: sub(mul(x, L), div(x, a)), mistake: `The remaining integral is $\\int 1\\,dx = x$. No division by $${a}$ is needed, because $\\frac{d}{dx}\\ln(${a}x) = \\frac{1}{x}$.` },
          { expr: div(1, x), mistake: 'That is the derivative. Integrate by parts with $u = \\ln x$ and $\\frac{dv}{dx} = 1$.' },
        ],
        steps: [
          `Write $\\ln(${a}x) = \\ln(${a}x)\\cdot 1$ and integrate by parts with $u = \\ln(${a}x)$, $\\frac{dv}{dx} = 1$. Then $\\frac{du}{dx} = \\frac{1}{x}$ and $v = x$.`,
          `$\\int \\ln(${a}x)\\,dx = x\\ln(${a}x) - \\int x\\cdot\\frac{1}{x}\\,dx$`,
          `$= x\\ln(${a}x) - \\int 1\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x^n ln(x) dx
  {
    id: 'i-parts-power-ln',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const n = r.int(2, 5);
      const m = n + 1;
      const first = mul(frac(1, m), pow(x, m), ln(x));
      const answer = sub(first, mul(frac(1, m * m), pow(x, m)));
      return {
        f: mul(pow(x, n), ln(x)),
        answer,
        wrong: [
          { expr: add(first, mul(frac(1, m * m), pow(x, m))), mistake: 'Sign error: the remaining integral is subtracted in integration by parts.' },
          { expr: sub(first, mul(frac(1, m), pow(x, m))), mistake: `The remaining integral $\\int \\frac{x^{${n}}}{${m}}\\,dx$ brings another factor of $\\frac{1}{${m}}$.` },
          { expr: sub(first, mul(frac(1, m * m), pow(x, n))), mistake: `The remaining integral $\\int \\frac{x^{${n}}}{${m}}\\,dx$ raises the power to $x^{${m}}$.` },
          { expr: first, mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
          { expr: mul(frac(1, m), pow(x, m), sub(mul(x, ln(x)), x)), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts.' },
        ],
        steps: [
          `Integrate by parts with $u = \\ln x$ and $\\frac{dv}{dx} = x^{${n}}$, so $\\frac{du}{dx} = \\frac{1}{x}$ and $v = \\frac{x^{${m}}}{${m}}$.`,
          '$\\int u\\,\\frac{dv}{dx}\\,dx = uv - \\int v\\,\\frac{du}{dx}\\,dx$',
          `$= ${tex(first)} - \\int \\frac{x^{${m}}}{${m}}\\cdot\\frac{1}{x}\\,dx = ${tex(first)} - \\int \\frac{x^{${n}}}{${m}}\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x (x² + a)^n dx
  {
    id: 'i-sub-x-bracket-power',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(1, 6);
      const n = r.int(2, 4);
      const u = add(pow(x, 2), a);
      const answer = mul(frac(1, 2 * (n + 1)), pow(u, n + 1));
      return {
        f: mul(x, pow(u, n)),
        answer,
        wrong: [
          { expr: mul(frac(1, n + 1), pow(u, n + 1)), mistake: `The factor $\\frac{1}{2}$ is missing: $\\frac{du}{dx} = 2x$, so $x\\,dx = \\frac{du}{2}$.` },
          { expr: mul(frac(2, n + 1), pow(u, n + 1)), mistake: 'Since $x\\,dx = \\frac{du}{2}$, the factor is $\\frac{1}{2}$, not $2$.' },
          { expr: mul(frac(1, 2 * n), pow(u, n + 1)), mistake: `The division is by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: mul(frac(1, 2 * (n + 1)), pow(u, n)), mistake: `The power must go up by one, to $${n + 1}$.` },
          { expr: mul(frac(1, 2 * (n + 1)), pow(x, 2), pow(u, n + 1)), mistake: 'A product cannot be integrated one factor at a time. Use the substitution $u = x^{2} + ' + a + '$.' },
        ],
        steps: [
          `Let $u = ${tex(u)}$, so $\\frac{du}{dx} = 2x$ and $x\\,dx = \\frac{du}{2}$.`,
          `$\\int u^{${n}}\\,\\frac{du}{2} = \\frac{1}{2}\\cdot\\frac{u^{${n + 1}}}{${n + 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x e^(a x²) dx
  {
    id: 'i-sub-x-exp-square',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(2, 6);
      const e = exp(mul(a, pow(x, 2)));
      const answer = mul(frac(1, 2 * a), e);
      return {
        f: mul(x, e),
        answer,
        wrong: [
          { expr: mul(frac(1, a), e), mistake: `The derivative of $${a}x^{2}$ is $${2 * a}x$, so $x\\,dx = \\frac{du}{${2 * a}}$. The factor is $\\frac{1}{${2 * a}}$, not $\\frac{1}{${a}}$.` },
          { expr: mul(frac(1, 2), e), mistake: `The derivative of $${a}x^{2}$ is $${2 * a}x$, not $2x$, so the factor is $\\frac{1}{${2 * a}}$.` },
          { expr: mul(2 * a, e), mistake: 'Integrating divides by the inner derivative; it does not multiply by it.' },
          { expr: e, mistake: `The chain rule factor is missing: $x\\,dx = \\frac{du}{${2 * a}}$.` },
          { expr: mul(frac(1, 4 * a), pow(x, 2), e), mistake: 'A product cannot be integrated one factor at a time. Use the substitution $u = ' + a + 'x^{2}$.' },
        ],
        steps: [
          `Let $u = ${tex(mul(a, pow(x, 2)))}$, so $\\frac{du}{dx} = ${2 * a}x$ and $x\\,dx = \\frac{du}{${2 * a}}$.`,
          `$\\int e^{u}\\,\\frac{du}{${2 * a}} = \\frac{1}{${2 * a}}e^{u}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ cos(x) sin^n(x) dx
  {
    id: 'i-sub-cos-sin-power',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const n = r.int(2, 5);
      const answer = mul(frac(1, n + 1), pow(sin(x), n + 1));
      return {
        f: mul(cos(x), pow(sin(x), n)),
        answer,
        wrong: [
          { expr: pow(sin(x), n + 1), mistake: `The power went up by one, but the result must be divided by the new power $${n + 1}$.` },
          { expr: mul(frac(1, n + 1), pow(sin(x), n)), mistake: `The power must go up by one, to $${n + 1}$.` },
          { expr: mul(frac(-1, n + 1), pow(sin(x), n + 1)), mistake: 'Sign error: $\\frac{d}{dx}\\sin x = +\\cos x$, so $\\cos x\\,dx = du$ with no minus sign.' },
          { expr: mul(frac(1, n), pow(sin(x), n + 1)), mistake: `The division is by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: mul(frac(-1, n + 1), pow(cos(x), n + 1)), mistake: 'The substitution is $u = \\sin x$, so the $\\sin$ is raised to the new power, not the $\\cos$.' },
        ],
        steps: [
          'Let $u = \\sin x$, so $\\frac{du}{dx} = \\cos x$ and $\\cos x\\,dx = du$.',
          `$\\int u^{${n}}\\,du = \\frac{u^{${n + 1}}}{${n + 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (ln x)^n / x dx
  {
    id: 'i-sub-ln-power-over-x',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const n = r.int(2, 5);
      const answer = mul(frac(1, n + 1), pow(ln(x), n + 1));
      return {
        f: div(pow(ln(x), n), x),
        answer,
        wrong: [
          { expr: pow(ln(x), n + 1), mistake: `The power went up by one, but the result must be divided by the new power $${n + 1}$.` },
          { expr: mul(frac(1, n + 1), pow(ln(x), n)), mistake: `The power must go up by one, to $${n + 1}$.` },
          { expr: mul(frac(1, n), pow(ln(x), n + 1)), mistake: `The division is by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: mul(n + 1, pow(ln(x), n + 1)), mistake: `The new power $${n + 1}$ must divide, not multiply.` },
        ],
        steps: [
          'Let $u = \\ln x$, so $\\frac{du}{dx} = \\frac{1}{x}$ and $\\frac{1}{x}\\,dx = du$.',
          `$\\int u^{${n}}\\,du = \\frac{u^{${n + 1}}}{${n + 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / ((x + a)(x + b)) dx
  {
    id: 'i-pf-simple',
    kind: 'integral',
    level: 'hard',
    topic: 'i-partial-fractions',
    build(r) {
      const a = r.int(1, 4);
      const d = r.int(2, 4);   // at least 2, so the factor 1/d really is a fraction
      const b = a + d;
      const p = add(x, a);
      const q = add(x, b);
      const answer = mul(frac(1, d), lnabs(div(p, q)));
      return {
        f: div(1, mul(p, q)),
        answer,
        wrong: [
          { expr: mul(frac(-1, d), lnabs(div(p, q))), mistake: `The ratio is upside down: the term with the plus sign is $\\frac{1}{x+${a}}$, so $x+${a}$ goes on top.` },
          { expr: lnabs(div(p, q)), mistake: `The factor $\\frac{1}{${b}-${a}} = \\frac{1}{${d}}$ from the partial fractions is missing.` },
          { expr: mul(frac(1, d), lnabs(mul(p, q))), mistake: 'The partial fractions are subtracted, which makes a quotient inside the logarithm, not a product.' },
          { expr: mul(lnabs(p), lnabs(q)), mistake: 'A product cannot be integrated one factor at a time. Split into partial fractions first.' },
          { expr: mul(frac(1, a + b), lnabs(div(p, q))), mistake: `The factor is $\\frac{1}{${b}-${a}}$, the difference of the two constants, not their sum.` },
        ],
        steps: [
          `Split into partial fractions: $\\frac{1}{(x+${a})(x+${b})} = \\frac{1}{${d}}\\left(\\frac{1}{x+${a}} - \\frac{1}{x+${b}}\\right)$.`,
          `$\\int = \\frac{1}{${d}}\\left(\\ln|x+${a}| - \\ln|x+${b}|\\right)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (px + q) / ((x + a)(x + b)) dx
  {
    id: 'i-pf-numerator',
    kind: 'integral',
    level: 'hard',
    topic: 'i-partial-fractions',
    build(r) {
      const a = r.int(1, 4);
      const b = a + r.int(1, 4);
      const A = r.int(1, 5);
      let B = r.nonZero(-4, 4);
      while (A + B === 0) B = r.nonZero(-4, 4);
      const p = A + B;
      const q = A * b + B * a;
      const top = add(mul(p, x), q);
      const fa = add(x, a);
      const fb = add(x, b);
      const den = mul(fa, fb);
      const answer = add(mul(A, lnabs(fa)), mul(B, lnabs(fb)));
      return {
        f: div(top, den),
        answer,
        wrong: [
          { expr: add(mul(B, lnabs(fa)), mul(A, lnabs(fb))), mistake: `The coefficients were swapped: $\\frac{${A}}{x+${a}}$ integrates to $${tex(mul(A, lnabs(fa)))}$.` },
          { expr: add(mul(A, lnabs(fa)), mul(-B, lnabs(fb))), mistake: `Sign error on the second term: $${tex(div(B, fb))}$ integrates to $${tex(mul(B, lnabs(fb)))}$.` },
          { expr: add(mul(p, lnabs(fa)), mul(q, lnabs(fb))), mistake: `The numerator coefficients cannot be used directly. Find $A$ and $B$ from $\\frac{A}{x+${a}} + \\frac{B}{x+${b}}$.` },
          { expr: add(lnabs(fa), lnabs(fb)), mistake: `Both numerators were taken as 1. Solve for them: here they are $${A}$ and $${B}$.` },
          { expr: lnabs(div(top, den)), mistake: 'The logarithm of a fraction is not its integral. Split into partial fractions first.' },
        ],
        steps: [
          `Split: $\\frac{${tex(top)}}{(x+${a})(x+${b})} = \\frac{A}{x+${a}} + \\frac{B}{x+${b}}$, so $${tex(top)} = A(x+${b}) + B(x+${a})$.`,
          `Putting $x = -${a}$ gives $A = ${A}$ and putting $x = -${b}$ gives $B = ${B}$.`,
          `$\\int \\left(${tex(add(div(A, fa), div(B, fb)))}\\right)dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / (x² − a²) dx
  {
    id: 'i-pf-difference-squares',
    kind: 'integral',
    level: 'hard',
    topic: 'i-partial-fractions',
    build(r) {
      const a = r.int(2, 6);
      const den = sub(pow(x, 2), a * a);
      const lo = sub(x, a);
      const hi = add(x, a);
      const answer = mul(frac(1, 2 * a), lnabs(div(lo, hi)));
      return {
        f: div(1, den),
        answer,
        wrong: [
          { expr: mul(frac(1, 2 * a), lnabs(div(hi, lo))), mistake: `Sign error: $\\frac{1}{x-${a}}$ is the term with the plus sign, so the ratio is $\\frac{x-${a}}{x+${a}}$.` },
          { expr: lnabs(div(lo, hi)), mistake: `The factor $\\frac{1}{2\\cdot${a}} = \\frac{1}{${2 * a}}$ from the partial fractions is missing.` },
          { expr: mul(frac(1, a), lnabs(div(lo, hi))), mistake: `The partial fractions have $\\frac{1}{${2 * a}}$ in front, since $(x+${a}) - (x-${a}) = ${2 * a}$.` },
          { expr: mul(frac(1, a), arctan(div(x, a))), mistake: '$\\arctan$ goes with $x^{2} + a^{2}$. Here the denominator factorises, so use partial fractions.' },
          { expr: mul(frac(1, 2 * a), lnabs(den)), mistake: 'The logarithm of the denominator is not the integral. Split into partial fractions first.' },
        ],
        steps: [
          `Factorise $x^{2} - ${a * a} = (x-${a})(x+${a})$ and split: $\\frac{1}{x^{2}-${a * a}} = \\frac{1}{${2 * a}}\\left(\\frac{1}{x-${a}} - \\frac{1}{x+${a}}\\right)$.`,
          `$\\int = \\frac{1}{${2 * a}}\\left(\\ln|x-${a}| - \\ln|x+${a}|\\right)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / (x² + a²) dx
  {
    id: 'i-invtrig-arctan-quadratic',
    kind: 'integral',
    level: 'hard',
    topic: 'i-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const den = add(pow(x, 2), a * a);
      const answer = mul(frac(1, a), arctan(div(x, a)));
      return {
        f: div(1, den),
        answer,
        wrong: [
          { expr: arctan(div(x, a)), mistake: `The factor $\\frac{1}{${a}}$ is missing: $\\int \\frac{1}{x^{2}+a^{2}}\\,dx = \\frac{1}{a}\\arctan\\frac{x}{a}$.` },
          { expr: mul(frac(1, a * a), arctan(div(x, a))), mistake: `The factor is $\\frac{1}{a} = \\frac{1}{${a}}$, not $\\frac{1}{a^{2}}$.` },
          { expr: mul(a, arctan(div(x, a))), mistake: `The factor is $\\frac{1}{${a}}$, not $${a}$.` },
          { expr: mul(frac(1, a), arctan(x)), mistake: `The argument must be $\\frac{x}{${a}}$, not $x$.` },
          { expr: mul(frac(1, 2 * a), ln(den)), mistake: 'A logarithm would need $x$ in the numerator. For a constant numerator the integral is an arctangent.' },
        ],
        steps: [
          `Recognise $\\frac{1}{x^{2}+a^{2}}$ with $a = ${a}$, and use $\\int \\frac{1}{x^{2}+a^{2}}\\,dx = \\frac{1}{a}\\arctan\\frac{x}{a}$.`,
          `$\\int \\frac{1}{${tex(den)}}\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / √(a² − x²) dx
  {
    id: 'i-invtrig-arcsin',
    kind: 'integral',
    level: 'hard',
    topic: 'i-inverse-trig',
    build(r) {
      const a = r.int(2, 9);
      const root = sqrt(sub(a * a, pow(x, 2)));
      const answer = arcsin(div(x, a));
      return {
        f: div(1, root),
        answer,
        wrong: [
          { expr: mul(frac(1, a), arcsin(div(x, a))), mistake: 'There is no extra factor: $\\int \\frac{1}{\\sqrt{a^{2}-x^{2}}}\\,dx = \\arcsin\\frac{x}{a}$.' },
          { expr: arcsin(x), mistake: `The argument must be $\\frac{x}{${a}}$, not $x$.` },
          { expr: mul(a, arcsin(div(x, a))), mistake: 'There is no factor of $a$: $\\int \\frac{1}{\\sqrt{a^{2}-x^{2}}}\\,dx = \\arcsin\\frac{x}{a}$.' },
          { expr: mul(frac(1, a), arctan(div(x, a))), mistake: '$\\arctan$ goes with $x^{2}+a^{2}$ in the denominator. A square root of $a^{2}-x^{2}$ gives $\\arcsin$.' },
          { expr: mul(-1, root), mistake: 'The power rule does not give this. The integral of $\\frac{1}{\\sqrt{a^{2}-x^{2}}}$ is a standard result: $\\arcsin\\frac{x}{a}$.' },
        ],
        steps: [
          `Recognise $\\frac{1}{\\sqrt{a^{2}-x^{2}}}$ with $a = ${a}$, and use $\\int \\frac{1}{\\sqrt{a^{2}-x^{2}}}\\,dx = \\arcsin\\frac{x}{a}$.`,
          `$\\int \\frac{1}{${tex(root)}}\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / (1 + a²x²) dx
  {
    id: 'i-invtrig-arctan-linear',
    kind: 'integral',
    level: 'hard',
    topic: 'i-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const den = add(1, mul(a * a, pow(x, 2)));
      const ax = mul(a, x);
      const answer = mul(frac(1, a), arctan(ax));
      return {
        f: div(1, den),
        answer,
        wrong: [
          { expr: arctan(ax), mistake: `The chain rule factor is missing: divide by the derivative of $${tex(ax)}$, which is $${a}$.` },
          { expr: mul(a, arctan(ax)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: mul(frac(1, a * a), arctan(ax)), mistake: `Only one factor of $${a}$ divides: the inner derivative of $${tex(ax)}$ is $${a}$, not $${a * a}$.` },
          { expr: mul(frac(1, a), arctan(x)), mistake: `The argument must be $${tex(ax)}$, not $x$.` },
          { expr: mul(frac(1, 2 * a * a), ln(den)), mistake: 'A logarithm would need $x$ in the numerator. For a constant numerator the integral is an arctangent.' },
        ],
        steps: [
          `Write $1 + ${a * a}x^{2} = 1 + (${tex(ax)})^{2}$ and let $u = ${tex(ax)}$, so $dx = \\frac{du}{${a}}$.`,
          `$\\int \\frac{1}{1+u^{2}}\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\arctan(u)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x √(x + a) dx
  {
    id: 'i-sub-x-sqrt-linear',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(1, 6);
      const u = add(x, a);
      const h = frac(1, 2);
      const t = frac(3, 2);
      const q = frac(5, 2);
      const t1 = mul(frac(2, 5), pow(u, q));
      const t2 = mul(frac(2 * a, 3), pow(u, t));
      const answer = sub(t1, t2);
      return {
        f: mul(x, pow(u, h)),
        answer,
        wrong: [
          { expr: add(t1, t2), mistake: `Sign error: $x = u - ${a}$, so the second term is $-${a}u^{\\frac{1}{2}}$ and is subtracted.` },
          { expr: sub(t1, mul(frac(2, 3), pow(u, t))), mistake: `The factor $${a}$ from $x = u - ${a}$ is missing from the second term.` },
          { expr: mul(frac(2, 3), x, pow(u, t)), mistake: `The $x$ cannot be left outside. Write $x = u - ${a}$ and integrate each term in $u$.` },
          { expr: sub(mul(frac(2, 3), pow(u, q)), mul(frac(2 * a, 5), pow(u, t))), mistake: 'Each term is divided by its own new power: $\\frac{5}{2}$ for $u^{\\frac{5}{2}}$ and $\\frac{3}{2}$ for $u^{\\frac{3}{2}}$.' },
          { expr: t1, mistake: `Only the first term: $x = u - ${a}$ gives two terms, and the second has been left out.` },
        ],
        steps: [
          `Let $u = ${tex(u)}$, so $x = u - ${a}$ and $dx = du$.`,
          `$\\int (u - ${a})u^{\\frac{1}{2}}\\,du = \\int \\left(u^{\\frac{3}{2}} - ${a}u^{\\frac{1}{2}}\\right)du$`,
          `$= \\frac{2}{5}u^{\\frac{5}{2}} - ${tex(frac(2 * a, 3))}u^{\\frac{3}{2}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x³ e^(a x²) dx
  {
    id: 'i-sub-x3-exp-square',
    kind: 'integral',
    level: 'hard',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(2, 5);
      const e = exp(mul(a, pow(x, 2)));
      const bracket = sub(mul(a, pow(x, 2)), 1);
      const answer = mul(frac(1, 2 * a * a), bracket, e);
      return {
        f: mul(pow(x, 3), e),
        answer,
        wrong: [
          { expr: mul(bracket, e), mistake: `The factor $\\frac{1}{${2 * a * a}}$ is missing: $x^{2} = \\frac{u}{${a}}$ and $x\\,dx = \\frac{du}{${2 * a}}$.` },
          { expr: mul(frac(1, 2 * a * a), add(mul(a, pow(x, 2)), 1), e), mistake: 'Sign error: $\\int ue^{u}\\,du = ue^{u} - e^{u} = (u - 1)e^{u}$.' },
          { expr: mul(frac(1, 2 * a), bracket, e), mistake: `Both $x^{2} = \\frac{u}{${a}}$ and $x\\,dx = \\frac{du}{${2 * a}}$ contribute, giving $\\frac{1}{${2 * a * a}}$, not $\\frac{1}{${2 * a}}$.` },
          { expr: mul(frac(1, 2 * a * a), sub(pow(x, 2), 1), e), mistake: `The substitution $u = ${tex(mul(a, pow(x, 2)))}$ was not put back: the bracket is $u - 1 = ${tex(bracket)}$.` },
          { expr: mul(frac(1, 8 * a), pow(x, 4), e), mistake: 'A product cannot be integrated one factor at a time. Substitute $u = ' + tex(mul(a, pow(x, 2))) + '$ and use integration by parts.' },
        ],
        steps: [
          `Let $u = ${tex(mul(a, pow(x, 2)))}$, so $x\\,dx = \\frac{du}{${2 * a}}$ and $x^{2} = \\frac{u}{${a}}$. Then $x^{3}\\,dx = x^{2}\\cdot x\\,dx = \\frac{u}{${a * 2 * a}}\\,du$.`,
          `$\\int x^{3}e^{${tex(mul(a, pow(x, 2)))}}\\,dx = \\frac{1}{${2 * a * a}}\\int ue^{u}\\,du$`,
          'By parts, $\\int ue^{u}\\,du = ue^{u} - e^{u} = (u - 1)e^{u}$.',
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ e^(ax) sin(bx) dx
  {
    id: 'i-parts-exp-sin',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(1, 4);
      const b = r.int(1, 4);
      const e = exp(mul(a, x));
      const s = sin(mul(b, x));
      const c = cos(mul(b, x));
      const s2 = a * a + b * b;
      const d = a * a - b * b || a * b;
      const answer = mul(frac(1, s2), e, sub(mul(a, s), mul(b, c)));
      return {
        f: mul(e, s),
        answer,
        wrong: [
          { expr: mul(frac(1, s2), e, add(mul(a, s), mul(b, c))), mistake: 'Sign error: the second round of parts has the sign of $-\\int \\ldots\\cos$, which gives $a\\sin(bx) - b\\cos(bx)$.' },
          { expr: mul(frac(1, a * b), e, sub(mul(a, s), mul(b, c))), mistake: `Moving $I$ across gives $(1 + \\frac{${b * b}}{${a * a}})I$, so the divisor is $${a}^{2} + ${b}^{2} = ${s2}$, not $${a}\\cdot${b}$.` },
          { expr: mul(frac(1, d), e, sub(mul(a, s), mul(b, c))), mistake: `The divisor is $a^{2} + b^{2} = ${s2}$, a sum and not a difference.` },
          { expr: mul(frac(1, s2), e, sub(mul(b, s), mul(a, c))), mistake: `The coefficients are swapped: the sine keeps $a = ${a}$ and the cosine has $b = ${b}$.` },
          { expr: mul(frac(-1, a * b), e, c), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts, twice.' },
          { expr: mul(frac(1, a), e, s), mistake: 'Only the first term of the first round of parts: the remaining integral has been left out.' },
        ],
        steps: [
          `Let $I = \\int e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))})\\,dx$. By parts with $u = \\sin(${tex(mul(b, x))})$: $I = ${cf(1, a)}e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))}) - ${cf(b, a)}\\int e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))})\\,dx$.`,
          `By parts again with $u = \\cos(${tex(mul(b, x))})$: $\\int e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))})\\,dx = ${cf(1, a)}e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))}) + ${cf(b, a)}I$.`,
          `Substituting: $I = ${cf(1, a)}e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))}) - ${cf(b, a * a)}e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))}) - ${cf(b * b, a * a)}I$. Multiply by $${a * a}$ and collect: $${s2}I = e^{${tex(mul(a, x))}}\\left(${tex(sub(mul(a, s), mul(b, c)))}\\right)$.`,
          `$I = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ e^(ax) cos(bx) dx
  {
    id: 'i-parts-exp-cos',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(1, 4);
      const b = r.int(1, 4);
      const e = exp(mul(a, x));
      const s = sin(mul(b, x));
      const c = cos(mul(b, x));
      const s2 = a * a + b * b;
      const d = a * a - b * b || a * b;
      const answer = mul(frac(1, s2), e, add(mul(a, c), mul(b, s)));
      return {
        f: mul(e, c),
        answer,
        wrong: [
          { expr: mul(frac(1, s2), e, sub(mul(a, c), mul(b, s))), mistake: 'Sign error: the first round gives $+\\frac{b}{a}\\int e^{ax}\\sin(bx)\\,dx$ and the result is $a\\cos(bx) + b\\sin(bx)$.' },
          { expr: mul(frac(1, a * b), e, add(mul(a, c), mul(b, s))), mistake: `Moving $J$ across gives $(1 + \\frac{${b * b}}{${a * a}})J$, so the divisor is $${a}^{2} + ${b}^{2} = ${s2}$, not $${a}\\cdot${b}$.` },
          { expr: mul(frac(1, d), e, add(mul(a, c), mul(b, s))), mistake: `The divisor is $a^{2} + b^{2} = ${s2}$, a sum and not a difference.` },
          { expr: mul(frac(1, s2), e, add(mul(b, c), mul(a, s))), mistake: `The coefficients are swapped: the cosine keeps $a = ${a}$ and the sine has $b = ${b}$.` },
          { expr: mul(frac(1, a * b), e, s), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts, twice.' },
          { expr: mul(frac(1, a), e, c), mistake: 'Only the first term of the first round of parts: the remaining integral has been left out.' },
        ],
        steps: [
          `Let $J = \\int e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))})\\,dx$. By parts with $u = \\cos(${tex(mul(b, x))})$: $J = ${cf(1, a)}e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))}) + ${cf(b, a)}\\int e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))})\\,dx$.`,
          `By parts again with $u = \\sin(${tex(mul(b, x))})$: $\\int e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))})\\,dx = ${cf(1, a)}e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))}) - ${cf(b, a)}J$.`,
          `Substituting: $J = ${cf(1, a)}e^{${tex(mul(a, x))}}\\cos(${tex(mul(b, x))}) + ${cf(b, a * a)}e^{${tex(mul(a, x))}}\\sin(${tex(mul(b, x))}) - ${cf(b * b, a * a)}J$. Multiply by $${a * a}$ and collect: $${s2}J = e^{${tex(mul(a, x))}}\\left(${tex(add(mul(a, c), mul(b, s)))}\\right)$.`,
          `$J = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x² e^(ax) dx
  {
    id: 'i-parts-x2-exp',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 5);
      const e = exp(mul(a, x));
      const answer = mul(e, add(mul(frac(1, a), pow(x, 2)), mul(frac(-2, a * a), x), frac(2, a ** 3)));
      const alt = (p1, p2) => mul(e, add(mul(frac(1, a), pow(x, 2)), mul(p1, x), p2));
      return {
        f: mul(pow(x, 2), e),
        answer,
        wrong: [
          { expr: alt(frac(2, a * a), frac(2, a ** 3)), mistake: 'The signs alternate: each round of parts subtracts the next integral, so the terms go $+,\\ -,\\ +$.' },
          { expr: alt(frac(-2, a * a), 0), mistake: 'The second round of parts leaves a last term $+\\frac{2}{a^{3}}e^{ax}$, which has been dropped.' },
          { expr: alt(frac(-2, a), frac(2, a)), mistake: `Each round of parts brings another factor of $\\frac{1}{${a}}$: the terms have $\\frac{1}{${a}}$, $\\frac{1}{${a * a}}$ and $\\frac{1}{${a ** 3}}$.` },
          { expr: alt(frac(-1, a * a), frac(1, a ** 3)), mistake: 'The derivative of $x^{2}$ is $2x$, so the factor $2$ appears in the second term and again in the third.' },
          { expr: mul(frac(1, 3 * a), pow(x, 3), e), mistake: 'A product cannot be integrated one factor at a time. Use integration by parts, twice.' },
        ],
        steps: [
          `By parts with $u = x^{2}$ and $\\frac{dv}{dx} = e^{${tex(mul(a, x))}}$: $\\int x^{2}e^{${tex(mul(a, x))}}\\,dx = \\frac{x^{2}}{${a}}e^{${tex(mul(a, x))}} - \\frac{2}{${a}}\\int xe^{${tex(mul(a, x))}}\\,dx$.`,
          `Again with $u = x$: $\\int xe^{${tex(mul(a, x))}}\\,dx = \\frac{x}{${a}}e^{${tex(mul(a, x))}} - \\frac{1}{${a * a}}e^{${tex(mul(a, x))}}$.`,
          `Substituting: $\\frac{x^{2}}{${a}}e^{${tex(mul(a, x))}} - \\frac{2x}{${a * a}}e^{${tex(mul(a, x))}} + \\frac{2}{${a ** 3}}e^{${tex(mul(a, x))}}$.`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ arctan(ax) dx
  {
    id: 'i-parts-arctan',
    kind: 'integral',
    level: 'hard',
    topic: 'i-parts',
    build(r) {
      const a = r.int(2, 5);
      const A = arctan(mul(a, x));
      const L = ln(add(1, mul(a * a, pow(x, 2))));
      const answer = sub(mul(x, A), mul(frac(1, 2 * a), L));
      return {
        f: A,
        answer,
        wrong: [
          { expr: add(mul(x, A), mul(frac(1, 2 * a), L)), mistake: 'Sign error: the remaining integral is subtracted in integration by parts.' },
          { expr: sub(mul(x, A), L), mistake: `The remaining integral $\\int \\frac{${a}x}{1+${a * a}x^{2}}\\,dx$ gives $\\frac{1}{${2 * a}}\\ln(1+${a * a}x^{2})$; the factor $\\frac{1}{${2 * a}}$ is missing.` },
          { expr: sub(mul(x, A), mul(frac(1, 2), L)), mistake: `The numerator is $${a}x$, and $\\frac{d}{dx}(1+${a * a}x^{2}) = ${2 * a}x$, so the factor is $\\frac{1}{${2 * a}}$, not $\\frac{1}{2}$.` },
          { expr: sub(mul(x, A), mul(frac(1, a), L)), mistake: `The factor is $\\frac{1}{${2 * a}}$: the derivative of $1+${a * a}x^{2}$ is $${2 * a}x$, not $${a}x$.` },
          { expr: mul(x, A), mistake: 'Only the first term of integration by parts: the remaining integral has been left out.' },
        ],
        steps: [
          `Integrate by parts with $u = \\arctan(${tex(mul(a, x))})$ and $\\frac{dv}{dx} = 1$, so $\\frac{du}{dx} = \\frac{${a}}{1+${a * a}x^{2}}$ and $v = x$.`,
          `$\\int \\arctan(${tex(mul(a, x))})\\,dx = x\\arctan(${tex(mul(a, x))}) - \\int \\frac{${a}x}{1+${a * a}x^{2}}\\,dx$`,
          `For the remaining integral let $w = 1 + ${a * a}x^{2}$, so $x\\,dx = \\frac{dw}{${2 * a * a}}$ and it equals $\\frac{${a}}{${2 * a * a}}\\ln w = \\frac{1}{${2 * a}}\\ln w$.`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1 / (x² + 2bx + c) dx, completing the square
  {
    id: 'i-invtrig-complete-square',
    kind: 'integral',
    level: 'hard',
    topic: 'i-inverse-trig',
    build(r) {
      const b = r.nonZero(-4, 4);
      const k = r.int(2, 4);
      const c = b * b + k * k;
      const den = add(pow(x, 2), mul(2 * b, x), c);
      const shifted = add(x, b);
      const answer = mul(frac(1, k), arctan(div(shifted, k)));
      return {
        f: div(1, den),
        answer,
        wrong: [
          { expr: arctan(div(shifted, k)), mistake: `The factor $\\frac{1}{${k}}$ is missing: $\\int \\frac{1}{u^{2}+${k}^{2}}\\,du = \\frac{1}{${k}}\\arctan\\frac{u}{${k}}$.` },
          { expr: mul(frac(1, k), arctan(div(x, k))), mistake: `The shift was dropped: after completing the square the argument is $\\frac{${tex(shifted)}}{${k}}$.` },
          { expr: mul(frac(1, k), arctan(shifted)), mistake: `The argument must be divided by $${k}$: it is $\\frac{${tex(shifted)}}{${k}}$.` },
          { expr: mul(frac(1, k), arctan(div(add(x, -b), k))), mistake: `Sign error in the shift: $x^{2}+${tex(mul(2 * b, x))}$ completes to $(${tex(shifted)})^{2}$.` },
          { expr: mul(frac(1, k * k), arctan(div(shifted, k))), mistake: `The factor is $\\frac{1}{${k}}$, not $\\frac{1}{${k * k}}$.` },
        ],
        steps: [
          `Complete the square: $${tex(den)} = (${tex(shifted)})^{2} + ${c - b * b}$, since $${c} - ${b * b} = ${k * k} = ${k}^{2}$.`,
          `Let $u = ${tex(shifted)}$, so $du = dx$ and the integral is $\\int \\frac{1}{u^{2}+${k}^{2}}\\,du$.`,
          `$= \\frac{1}{${k}}\\arctan\\frac{u}{${k}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x² / (x² + a²) dx
  {
    id: 'i-invtrig-improper',
    kind: 'integral',
    level: 'hard',
    topic: 'i-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const den = add(pow(x, 2), a * a);
      const A = arctan(div(x, a));
      const answer = sub(x, mul(a, A));
      return {
        f: div(pow(x, 2), den),
        answer,
        wrong: [
          { expr: add(x, mul(a, A)), mistake: `Sign error: $\\frac{x^{2}}{x^{2}+${a * a}} = 1 - \\frac{${a * a}}{x^{2}+${a * a}}$, so the arctangent part is subtracted.` },
          { expr: sub(x, mul(frac(1, a), A)), mistake: `The arctangent part is $${a * a}\\cdot\\frac{1}{${a}}\\arctan\\frac{x}{${a}} = ${a}\\arctan\\frac{x}{${a}}$, not divided by $${a}$.` },
          { expr: sub(x, mul(a * a, A)), mistake: `The $${a * a}$ is divided by $${a}$ in the integral of $\\frac{1}{x^{2}+${a * a}}$, leaving $${a}$.` },
          { expr: sub(x, mul(a, arctan(x))), mistake: `The argument must be $\\frac{x}{${a}}$, not $x$.` },
          { expr: div(pow(x, 3), add(pow(x, 3), mul(3 * a * a, x))), mistake: 'A quotient cannot be integrated by integrating the top and the bottom separately. Divide first.' },
        ],
        steps: [
          `The top has the same degree as the bottom, so divide first: $\\frac{x^{2}}{x^{2}+${a * a}} = 1 - \\frac{${a * a}}{x^{2}+${a * a}}$.`,
          `$\\int \\left(1 - \\frac{${a * a}}{x^{2}+${a * a}}\\right)dx = x - ${a * a}\\int \\frac{1}{x^{2}+${a * a}}\\,dx$`,
          `Use $\\int \\frac{1}{x^{2}+${a}^{2}}\\,dx = \\frac{1}{${a}}\\arctan\\frac{x}{${a}}$, so the second term is $${a}\\arctan\\frac{x}{${a}}$.`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },
];
