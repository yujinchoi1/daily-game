// Integral templates, medium level: the reverse chain rule and
// simple substitutions of the form f'(x)/f(x).
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, csc, cot, exp, ln, lnabs, sqrt, tex } from '../expr.js';

export default [
  // ∫ cos(ax + b) dx
  {
    id: 'i-rc-cos-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 7);
      const b = r.nonZero(-7, 7);
      const inner = add(mul(a, x), b);
      const answer = mul(frac(1, a), sin(inner));
      return {
        f: cos(inner),
        answer,
        wrong: [
          { expr: mul(a, sin(inner)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: sin(inner), mistake: `The inner function is linear, so the result must be divided by its derivative $${a}$.` },
          { expr: mul(frac(-1, a), sin(inner)), mistake: 'Sign error: $\\int \\cos u\\,du = +\\sin u$.' },
          { expr: mul(frac(1, a), cos(inner)), mistake: 'The function must change: the integral of $\\cos$ is $\\sin$.' },
          { expr: mul(-a, sin(inner)), mistake: 'That is the derivative. Integrating gives $\\sin$ and divides by the inner derivative.' },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int \\cos(u)\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\sin(u)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ sin(ax) dx
  {
    id: 'i-rc-sin-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 9);
      const inner = mul(a, x);
      const answer = mul(frac(-1, a), cos(inner));
      return {
        f: sin(inner),
        answer,
        wrong: [
          { expr: mul(frac(1, a), cos(inner)), mistake: 'Sign error: $\\int \\sin u\\,du = -\\cos u$.' },
          { expr: mul(-a, cos(inner)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: neg(cos(inner)), mistake: `The result must be divided by the inner derivative $${a}$.` },
          { expr: mul(a, cos(inner)), mistake: `That is the derivative of $\\sin(${a}x)$ with the sign lost. Integrating divides by $${a}$ and gives $-\\cos$.` },
          { expr: mul(frac(-1, a), sin(inner)), mistake: 'The function must change: the integral of $\\sin$ is $-\\cos$.' },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int \\sin(u)\\,\\frac{du}{${a}} = -\\frac{1}{${a}}\\cos(u)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ e^(ax + b) dx
  {
    id: 'i-rc-exp-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 8);
      const b = r.nonZero(-6, 6);
      const inner = add(mul(a, x), b);
      const answer = mul(frac(1, a), exp(inner));
      return {
        f: exp(inner),
        answer,
        wrong: [
          { expr: mul(a, exp(inner)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: exp(inner), mistake: `The chain rule factor is missing: divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: div(exp(add(inner, 1)), add(inner, 1)), mistake: '$e^{u}$ is not a power of $u$: the power rule does not apply to it.' },
          { expr: mul(frac(1, b), exp(inner)), mistake: `The divisor is the derivative of the inside, $${a}$, not the constant term $${b}$.` },
          { expr: mul(frac(1, a), exp(mul(a, x))), mistake: `The constant $${b}$ in the exponent was dropped. It stays inside the exponent.` },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int e^{u}\\,\\frac{du}{${a}} = \\frac{1}{${a}}e^{u}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (ax + b)^n dx
  {
    id: 'i-rc-power-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 6);
      const b = r.nonZero(-7, 7);
      const n = r.int(2, 5);
      const inner = add(mul(a, x), b);
      const answer = mul(frac(1, a * (n + 1)), pow(inner, n + 1));
      return {
        f: pow(inner, n),
        answer,
        wrong: [
          { expr: mul(frac(1, n + 1), pow(inner, n + 1)), mistake: `The chain rule factor is missing: also divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(frac(a, n + 1), pow(inner, n + 1)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: mul(frac(1, a * n), pow(inner, n + 1)), mistake: `The division is by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: mul(frac(1, a * (n + 1)), pow(inner, n)), mistake: `The power must go up by one, to $${n + 1}$.` },
          { expr: mul(a * n, pow(inner, n - 1)), mistake: 'That is the derivative. Integrating raises the power and divides by the new power.' },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int u^{${n}}\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\cdot\\frac{u^{${n + 1}}}{${n + 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1/(ax + b) dx
  {
    id: 'i-rc-reciprocal-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 8);
      const b = r.int(1, 9);
      const inner = add(mul(a, x), b);
      const answer = mul(frac(1, a), lnabs(inner));
      return {
        f: div(1, inner),
        answer,
        wrong: [
          { expr: lnabs(inner), mistake: `The chain rule factor is missing: divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(a, lnabs(inner)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: div(-a, pow(inner, 2)), mistake: 'That is the derivative of $\\frac{1}{u}$. The integral of $\\frac{1}{u}$ is $\\ln|u|$.' },
          { expr: mul(frac(1, a), lnabs(mul(a, x))), mistake: `The constant $${b}$ was dropped. The logarithm is of the whole expression $${tex(inner)}$.` },
          { expr: div(lnabs(inner), mul(a, inner)), mistake: `The result is $\\frac{1}{${a}}\\ln|${tex(inner)}|$ on its own. The expression $${tex(inner)}$ is not divided into it again.` },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int \\frac{1}{u}\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\ln|u|$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ sec²(ax) dx
  {
    id: 'i-rc-sec2-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    domain: [0.05, 0.2],   // keeps ax well short of π/2
    build(r) {
      const a = r.int(2, 6);
      const inner = mul(a, x);
      const answer = mul(frac(1, a), tan(inner));
      return {
        f: pow(sec(inner), 2),
        answer,
        wrong: [
          { expr: mul(a, tan(inner)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: tan(inner), mistake: `The chain rule factor is missing: divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(frac(1, a), sec(inner)), mistake: '$\\sec^{2}u$ is the derivative of $\\tan u$, so its integral is $\\tan u$, not $\\sec u$.' },
          { expr: mul(frac(-1, a), cot(inner)), mistake: '$-\\cot u$ is the integral of $\\csc^{2}u$, not of $\\sec^{2}u$.' },
          { expr: mul(frac(1, 3 * a), pow(sec(inner), 3)), mistake: 'The power rule does not apply to $\\sec^{2}u$: $\\sec u$ is not the variable.' },
        ],
        steps: [
          `Let $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$ and $dx = \\frac{du}{${a}}$.`,
          `$\\int \\sec^{2}(u)\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\tan(u)$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ 1/(ax + b)^n dx, n >= 2
  {
    id: 'i-rc-negative-power-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 6);
      const b = r.int(1, 8);
      const n = r.int(2, 4);
      const inner = add(mul(a, x), b);
      const answer = div(-1, mul(a * (n - 1), pow(inner, n - 1)));
      return {
        f: div(1, pow(inner, n)),
        answer,
        wrong: [
          { expr: div(1, mul(a * (n - 1), pow(inner, n - 1))), mistake: 'Sign error: raising $u^{-n}$ to $u^{-n+1}$ and dividing by the negative power $-n+1$ gives a minus sign.' },
          { expr: div(-1, mul(n - 1, pow(inner, n - 1))), mistake: `The chain rule factor is missing: also divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: div(-1, mul(a * (n + 1), pow(inner, n + 1))), mistake: `The power of $u^{-${n}}$ goes up by one to $u^{-${n - 1}}$, not down to $u^{-${n + 1}}$.` },
          { expr: div(-1, mul(a * n, pow(inner, n - 1))), mistake: `Divide by the new power $${n - 1}$ (with the inner derivative $${a}$), not by the old power $${n}$.` },
          { expr: div(-a * n, pow(inner, n + 1)), mistake: 'That is the derivative. Integrating raises the power by one and divides by it.' },
        ],
        steps: [
          `Write the integrand as a power: $(${tex(inner)})^{-${n}}$. Let $u = ${tex(inner)}$, so $dx = \\frac{du}{${a}}$.`,
          `$\\int u^{-${n}}\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\cdot\\frac{u^{-${n - 1}}}{-${n - 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ √(ax + b) dx
  {
    id: 'i-rc-sqrt-linear',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 6);
      const b = r.int(1, 9);
      const inner = add(mul(a, x), b);
      const h = frac(1, 2);
      const t = frac(3, 2);
      const answer = mul(frac(2, 3 * a), pow(inner, t));
      return {
        f: pow(inner, h),
        answer,
        wrong: [
          { expr: mul(frac(2, 3), pow(inner, t)), mistake: `The chain rule factor is missing: also divide by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(frac(2 * a, 3), pow(inner, t)), mistake: `Integrating divides by the inner derivative $${a}$; it does not multiply by it.` },
          { expr: mul(frac(1, a), pow(inner, t)), mistake: 'Dividing by the new power $\\frac{3}{2}$ means multiplying by $\\frac{2}{3}$; this factor is missing.' },
          { expr: mul(frac(3, 2 * a), pow(inner, t)), mistake: 'Dividing by $\\frac{3}{2}$ means multiplying by $\\frac{2}{3}$, not by $\\frac{3}{2}$.' },
          { expr: div(a, mul(2, pow(inner, h))), mistake: 'That is the derivative. Integrating raises the power by one and divides by the new power.' },
        ],
        steps: [
          `Write the root as a power and let $u = ${tex(inner)}$, so $dx = \\frac{du}{${a}}$.`,
          `$\\int u^{\\frac{1}{2}}\\,\\frac{du}{${a}} = \\frac{1}{${a}}\\cdot\\frac{u^{\\frac{3}{2}}}{\\frac{3}{2}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (sin(ax) + e^(bx)) dx
  {
    id: 'i-rc-sum-sin-exp',
    kind: 'integral',
    level: 'medium',
    topic: 'i-reverse-chain',
    build(r) {
      const a = r.int(2, 6);
      const b = r.int(2, 5);
      const f = add(sin(mul(a, x)), exp(mul(b, x)));
      const answer = add(mul(frac(-1, a), cos(mul(a, x))), mul(frac(1, b), exp(mul(b, x))));
      return {
        f,
        answer,
        wrong: [
          { expr: add(mul(frac(1, a), cos(mul(a, x))), mul(frac(1, b), exp(mul(b, x)))), mistake: 'Sign error: $\\int \\sin u\\,du = -\\cos u$.' },
          { expr: add(neg(cos(mul(a, x))), exp(mul(b, x))), mistake: 'The chain rule factors are missing: each term must be divided by the derivative of its inside.' },
          { expr: add(mul(-a, cos(mul(a, x))), mul(b, exp(mul(b, x)))), mistake: 'Integrating divides by the inner derivative; it does not multiply by it.' },
          { expr: add(mul(frac(-1, a), cos(mul(a, x))), exp(mul(b, x))), mistake: `The $e^{${tex(mul(b, x))}}$ term must also be divided by its inner derivative $${b}$.` },
          { expr: add(mul(frac(-1, a * b), cos(mul(a, x))), mul(frac(1, a * b), exp(mul(b, x)))), mistake: `Each term is divided only by the derivative of its own inside: $${a}$ for the sine term and $${b}$ for the exponential, not by both.` },
          { expr: add(mul(frac(-1, b), cos(mul(a, x))), mul(frac(1, a), exp(mul(b, x)))), mistake: `The inner derivatives were swapped: the sine term is divided by $${a}$ and the exponential by $${b}$.` },
          { expr: add(mul(a, cos(mul(a, x))), mul(b, exp(mul(b, x)))), mistake: 'That is the derivative. Integrating divides by the inner derivative and turns $\\sin$ into $-\\cos$.' },
        ],
        steps: [
          'Integrate term by term, dividing each by the derivative of its inside.',
          `$\\int \\sin(${tex(mul(a, x))})\\,dx = ${tex(mul(frac(-1, a), cos(mul(a, x))))}$ and $\\int e^{${tex(mul(b, x))}}\\,dx = ${tex(mul(frac(1, b), exp(mul(b, x))))}$.`,
          `$\\int \\left(${tex(f)}\\right)\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ x / (x² + a) dx
  {
    id: 'i-sub-x-over-quadratic',
    kind: 'integral',
    level: 'medium',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(1, 9);
      const u = add(pow(x, 2), a);
      const answer = mul(frac(1, 2), ln(u));
      return {
        f: div(x, u),
        answer,
        wrong: [
          { expr: ln(u), mistake: `The factor $\\frac{1}{2}$ is missing: $\\frac{du}{dx} = 2x$, so $x\\,dx = \\frac{du}{2}$.` },
          { expr: mul(2, ln(u)), mistake: 'Since $x\\,dx = \\frac{du}{2}$, the factor is $\\frac{1}{2}$, not $2$.' },
          { expr: mul(frac(1, 2), ln(x)), mistake: `The logarithm must be of the whole denominator $${tex(u)}$, not just of $x$.` },
          { expr: mul(frac(1, 2), ln(pow(x, 2))), mistake: `The constant $${a}$ was dropped. The logarithm is of the whole denominator $${tex(u)}$.` },
          { expr: mul(frac(1, 2), pow(x, 2), ln(u)), mistake: 'A quotient cannot be integrated factor by factor. Use the substitution $u = ' + tex(u) + '$.' },
        ],
        steps: [
          `Let $u = ${tex(u)}$, so $\\frac{du}{dx} = 2x$ and $x\\,dx = \\frac{du}{2}$.`,
          '$\\int \\frac{1}{u}\\,\\frac{du}{2} = \\frac{1}{2}\\ln|u|$, and $u > 0$ here.',
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ e^x / (e^x + a) dx
  {
    id: 'i-sub-exp-over-exp-plus',
    kind: 'integral',
    level: 'medium',
    topic: 'i-substitution',
    build(r) {
      const a = r.int(1, 9);
      const u = add(exp(x), a);
      const answer = ln(u);
      return {
        f: div(exp(x), u),
        answer,
        wrong: [
          { expr: ln(add(x, a)), mistake: `The logarithm must be of the whole denominator $${tex(u)}$, with $e^{x}$ kept.` },
          { expr: mul(exp(x), ln(u)), mistake: 'A quotient cannot be integrated factor by factor. Use the substitution $u = ' + tex(u) + '$.' },
          { expr: mul(frac(1, a), ln(u)), mistake: `No factor of $\\frac{1}{${a}}$ appears: $\\frac{du}{dx} = e^{x}$ exactly cancels the numerator.` },
          { expr: div(mul(a, exp(x)), pow(u, 2)), mistake: 'That is the derivative. Use the substitution $u = ' + tex(u) + '$ and integrate $\\frac{1}{u}$.' },
        ],
        steps: [
          `Let $u = ${tex(u)}$, so $\\frac{du}{dx} = e^{x}$ and $e^{x}\\,dx = du$.`,
          '$\\int \\frac{1}{u}\\,du = \\ln|u|$, and $u > 0$ here.',
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },
];
