// Integral templates, easy level: power rule, basic trig, exponentials and 1/x.
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, csc, cot, exp, ln, lnabs, sqrt, tex } from '../expr.js';

export default [
  // ∫ a x^n dx
  {
    id: 'i-power-single',
    kind: 'integral',
    level: 'easy',
    topic: 'i-power',
    build(r) {
      const a = r.int(2, 9);
      const n = r.int(2, 6);
      const answer = mul(frac(a, n + 1), pow(x, n + 1));
      return {
        f: mul(a, pow(x, n)),
        answer,
        wrong: [
          { expr: mul(a, pow(x, n + 1)), mistake: `The power went up by one, but the result must also be divided by the new power, $${n + 1}$.` },
          { expr: mul(frac(a, n + 1), pow(x, n)), mistake: 'The result must have its power raised by one: $x^{n}$ becomes $x^{n+1}$.' },
          { expr: mul(a * n, pow(x, n - 1)), mistake: 'That is the derivative. Integrating raises the power and divides by the new power.' },
          { expr: mul(frac(a, n), pow(x, n + 1)), mistake: `The division is by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: mul(a * (n + 1), pow(x, n + 1)), mistake: `The new power $${n + 1}$ must divide, not multiply.` },
        ],
        steps: [
          'Use the power rule $\\int x^{n}\\,dx = \\frac{x^{n+1}}{n+1} + C$, keeping the constant multiplier outside.',
          `$\\int ${tex(mul(a, pow(x, n)))}\\,dx = ${a}\\cdot\\frac{x^{${n + 1}}}{${n + 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (a x^p + b x^q + c) dx, a three-term polynomial
  {
    id: 'i-power-polynomial',
    kind: 'integral',
    level: 'easy',
    topic: 'i-power',
    build(r) {
      const p = r.int(3, 5);
      const q = r.int(1, 2);
      const a = r.int(2, 8);
      const b = r.int(2, 8);
      const c = r.nonZero(-8, 8);
      const f = add(mul(a, pow(x, p)), mul(b, pow(x, q)), c);
      const answer = add(mul(frac(a, p + 1), pow(x, p + 1)), mul(frac(b, q + 1), pow(x, q + 1)), mul(c, x));
      return {
        f,
        answer,
        wrong: [
          { expr: add(mul(a, pow(x, p + 1)), mul(b, pow(x, q + 1)), mul(c, x)), mistake: 'Each power was raised by one, but the terms were not divided by their new powers.' },
          { expr: add(mul(frac(a, p + 1), pow(x, p + 1)), mul(frac(b, q + 1), pow(x, q + 1)), c), mistake: `The constant term $${c}$ integrates to $${tex(mul(c, x))}$, not to itself.` },
          { expr: add(mul(a * p, pow(x, p - 1)), mul(b * q, pow(x, q - 1))), mistake: 'That is the derivative. Integrating raises each power and divides by the new power.' },
          { expr: add(mul(frac(a, p + 1), pow(x, p + 1)), mul(b, pow(x, q)), mul(c, x)), mistake: `The middle term $${tex(mul(b, pow(x, q)))}$ was left unchanged instead of being integrated.` },
          { expr: add(mul(frac(a, p), pow(x, p + 1)), mul(frac(b, q), pow(x, q + 1)), mul(c, x)), mistake: 'Each term must be divided by its new power, not its old power.' },
        ],
        steps: [
          'Integrate term by term with $\\int x^{n}\\,dx = \\frac{x^{n+1}}{n+1}$.',
          `$\\int ${tex(mul(a, pow(x, p)))}\\,dx = ${tex(mul(frac(a, p + 1), pow(x, p + 1)))}$ and $\\int ${tex(mul(b, pow(x, q)))}\\,dx = ${tex(mul(frac(b, q + 1), pow(x, q + 1)))}$.`,
          `A constant integrates to the constant times $x$: $\\int ${c}\\,dx = ${tex(mul(c, x))}$.`,
          `$\\int \\left(${tex(f)}\\right)\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ a / x^n dx, n >= 2
  {
    id: 'i-power-negative',
    kind: 'integral',
    level: 'easy',
    topic: 'i-power',
    build(r) {
      const a = r.int(2, 9);
      const n = r.int(2, 5);
      const answer = div(-a, mul(n - 1, pow(x, n - 1)));
      return {
        f: div(a, pow(x, n)),
        answer,
        wrong: [
          { expr: div(a, mul(n - 1, pow(x, n - 1))), mistake: 'Sign error: the new power is negative, $x^{-n+1}$, so the sign of the result is minus.' },
          { expr: div(-a, mul(n + 1, pow(x, n + 1))), mistake: `The power of $x^{-${n}}$ goes up by one to $x^{-${n - 1}}$, not down to $x^{-${n + 1}}$.` },
          { expr: div(-a, mul(n, pow(x, n - 1))), mistake: `Divide by the new power $-${n - 1}$, not by the old power $-${n}$.` },
          { expr: div(-a * n, pow(x, n + 1)), mistake: 'That is the derivative. Integrating raises the power and divides by it.' },
          { expr: div(-a, pow(x, n - 1)), mistake: `The result must be divided by the new power, $${n - 1}$.` },
        ],
        steps: [
          `Write the integrand as a power: $\\frac{${a}}{x^{${n}}} = ${a}x^{-${n}}$.`,
          `$\\int ${a}x^{-${n}}\\,dx = ${a}\\cdot\\frac{x^{-${n - 1}}}{-${n - 1}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ a x^(p/q) dx, a root or fractional power
  {
    id: 'i-power-root',
    kind: 'integral',
    level: 'easy',
    topic: 'i-power',
    build(r) {
      const [p, q] = r.pick([[1, 2], [1, 3], [3, 2], [2, 3]]);
      const a = r.int(2, 8);
      const old = frac(p, q);
      const up = frac(p + q, q);
      const answer = mul(frac(a * q, p + q), pow(x, up));
      return {
        f: mul(a, pow(x, old)),
        answer,
        wrong: [
          { expr: mul(a, pow(x, up)), mistake: `The power went up to $${tex(up)}$, but the result must be divided by $${tex(up)}$ (that is, multiplied by its reciprocal).` },
          { expr: mul(frac(a * q, p + q), pow(x, old)), mistake: 'The power of $x$ must go up by one.' },
          { expr: mul(frac(a * (p + q), q), pow(x, up)), mistake: `Dividing by $${tex(up)}$ means multiplying by $${tex(frac(q, p + q))}$, not by $${tex(up)}$.` },
          { expr: mul(frac(a * q, p), pow(x, up)), mistake: `Divide by the new power $${tex(up)}$, not the old power $${tex(old)}$.` },
          { expr: mul(frac(a * p, q), pow(x, frac(p - q, q))), mistake: 'That is the derivative. Integrating raises the power by one and divides by the new power.' },
        ],
        steps: [
          `Write the integrand as a power: $${tex(mul(a, pow(x, old)))}$.`,
          `Raise the power by one: $${tex(old)} + 1 = ${tex(up)}$, then divide by $${tex(up)}$.`,
          `$\\int ${tex(mul(a, pow(x, old)))}\\,dx = ${a}\\cdot\\frac{x^{${tex(up)}}}{${tex(up)}}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (a sin x + b cos x) dx
  {
    id: 'i-trig-sin-cos',
    kind: 'integral',
    level: 'easy',
    topic: 'i-trig',
    build(r) {
      const a = r.int(2, 8);
      const b = r.nonZero(-8, 8);
      const f = add(mul(a, sin(x)), mul(b, cos(x)));
      const answer = add(mul(-a, cos(x)), mul(b, sin(x)));
      return {
        f,
        answer,
        wrong: [
          { expr: add(mul(a, cos(x)), mul(b, sin(x))), mistake: 'Sign error: $\\int \\sin x\\,dx = -\\cos x$.' },
          { expr: add(mul(-a, cos(x)), mul(-b, sin(x))), mistake: 'Sign error: $\\int \\cos x\\,dx = +\\sin x$.' },
          { expr: add(mul(a, cos(x)), mul(-b, sin(x))), mistake: 'That is the derivative. The integral of $\\sin x$ is $-\\cos x$ and of $\\cos x$ is $\\sin x$.' },
          { expr: add(mul(a, sin(x)), mul(b, cos(x))), mistake: 'The functions were left unchanged. Integrating changes $\\sin$ into $-\\cos$ and $\\cos$ into $\\sin$.' },
          { expr: add(mul(-a, sin(x)), mul(b, cos(x))), mistake: 'Integrating does not keep the same function: $\\sin x$ becomes $-\\cos x$ and $\\cos x$ becomes $\\sin x$.' },
        ],
        steps: [
          'Use $\\int \\sin x\\,dx = -\\cos x$ and $\\int \\cos x\\,dx = \\sin x$.',
          `$\\int ${tex(mul(a, sin(x)))}\\,dx = ${tex(mul(-a, cos(x)))}$ and $\\int ${tex(mul(b, cos(x)))}\\,dx = ${tex(mul(b, sin(x)))}$.`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ a sec²(x) dx
  {
    id: 'i-trig-sec2',
    kind: 'integral',
    level: 'easy',
    topic: 'i-trig',
    build(r) {
      const a = r.int(2, 9);
      const answer = mul(a, tan(x));
      return {
        f: mul(a, pow(sec(x), 2)),
        answer,
        wrong: [
          { expr: mul(a, sec(x)), mistake: '$\\sec^{2}x$ is the derivative of $\\tan x$, so its integral is $\\tan x$, not $\\sec x$.' },
          { expr: mul(-a, cot(x)), mistake: '$-\\cot x$ is the integral of $\\csc^{2}x$, not of $\\sec^{2}x$.' },
          { expr: mul(frac(a, 3), pow(sec(x), 3)), mistake: 'The power rule does not apply to $\\sec^{2}x$: $\\sec x$ is not the variable.' },
          { expr: mul(2 * a, pow(sec(x), 2), tan(x)), mistake: 'That is the derivative. The integral of $\\sec^{2}x$ is $\\tan x$.' },
          { expr: mul(a, sec(x), tan(x)), mistake: '$\\sec x\\tan x$ is the derivative of $\\sec x$, not the integral of $\\sec^{2}x$.' },
        ],
        steps: [
          'Recall that $\\frac{d}{dx}\\tan x = \\sec^{2}x$, so $\\int \\sec^{2}x\\,dx = \\tan x$.',
          `$\\int ${tex(mul(a, pow(sec(x), 2)))}\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ a sec(x) tan(x) dx
  {
    id: 'i-trig-sec-tan',
    kind: 'integral',
    level: 'easy',
    topic: 'i-trig',
    build(r) {
      const a = r.int(2, 9);
      const answer = mul(a, sec(x));
      return {
        f: mul(a, sec(x), tan(x)),
        answer,
        wrong: [
          { expr: mul(a, tan(x)), mistake: '$\\tan x$ is the integral of $\\sec^{2}x$. The integral of $\\sec x\\tan x$ is $\\sec x$.' },
          { expr: mul(a, pow(sec(x), 2)), mistake: '$\\sec^{2}x$ is the derivative of $\\tan x$, not the integral of $\\sec x\\tan x$.' },
          { expr: mul(-a, csc(x)), mistake: '$-\\csc x$ is the integral of $\\csc x\\cot x$, not of $\\sec x\\tan x$.' },
          { expr: mul(-a, sec(x)), mistake: 'Sign error: $\\frac{d}{dx}\\sec x = +\\sec x\\tan x$, so there is no minus sign.' },
          { expr: mul(a, sec(x), tan(x)), mistake: 'The function was left unchanged. $\\sec x\\tan x$ is the derivative of $\\sec x$.' },
        ],
        steps: [
          'Recall that $\\frac{d}{dx}\\sec x = \\sec x\\tan x$, so $\\int \\sec x\\tan x\\,dx = \\sec x$.',
          `$\\int ${tex(mul(a, sec(x), tan(x)))}\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (a e^x + b x^n) dx
  {
    id: 'i-exp-plus-power',
    kind: 'integral',
    level: 'easy',
    topic: 'i-exp-ln',
    build(r) {
      const a = r.int(2, 8);
      const b = r.int(2, 8);
      const n = r.int(2, 4);
      const f = add(mul(a, exp(x)), mul(b, pow(x, n)));
      const answer = add(mul(a, exp(x)), mul(frac(b, n + 1), pow(x, n + 1)));
      return {
        f,
        answer,
        wrong: [
          { expr: add(mul(a, exp(x)), mul(b, pow(x, n + 1))), mistake: `The power term was raised to $x^{${n + 1}}$ but not divided by $${n + 1}$.` },
          { expr: add(mul(a, exp(x)), mul(frac(b, n + 1), pow(x, n))), mistake: `The power of $x$ must go up by one, to $x^{${n + 1}}$.` },
          { expr: add(mul(a, exp(x)), mul(b * n, pow(x, n - 1))), mistake: 'The power term was differentiated instead of integrated.' },
          { expr: add(mul(a, exp(x)), mul(frac(b, n), pow(x, n + 1))), mistake: `Divide by the new power $${n + 1}$, not the old power $${n}$.` },
          { expr: add(div(mul(a, exp(add(x, 1))), add(x, 1)), mul(frac(b, n + 1), pow(x, n + 1))), mistake: '$e^{x}$ is not a power of $x$: the power rule does not apply to it. Its integral is $e^{x}$ itself.' },
        ],
        steps: [
          'Integrate term by term. $\\int e^{x}\\,dx = e^{x}$ and $\\int x^{n}\\,dx = \\frac{x^{n+1}}{n+1}$.',
          `$\\int ${tex(mul(a, exp(x)))}\\,dx = ${tex(mul(a, exp(x)))}$ and $\\int ${tex(mul(b, pow(x, n)))}\\,dx = ${tex(mul(frac(b, n + 1), pow(x, n + 1)))}$.`,
          `$\\int \\left(${tex(f)}\\right)\\,dx = ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ a/x dx
  {
    id: 'i-ln-reciprocal',
    kind: 'integral',
    level: 'easy',
    topic: 'i-exp-ln',
    build(r) {
      const a = r.int(2, 9);
      const answer = mul(a, lnabs(x));
      return {
        f: div(a, x),
        answer,
        wrong: [
          { expr: div(-a, pow(x, 2)), mistake: 'That is the derivative. The integral of $\\frac{1}{x}$ is $\\ln|x|$.' },
          { expr: div(lnabs(x), a), mistake: `The constant multiplier $${a}$ stays as a multiplier. It is not divided into the result.` },
          { expr: div(-a, mul(2, pow(x, 2))), mistake: 'The power rule fails for $x^{-1}$, since it would divide by zero. The integral of $\\frac{1}{x}$ is $\\ln|x|$.' },
          { expr: mul(a, x, lnabs(x)), mistake: `The constant $${a}$ multiplies $\\ln|x|$; there is no extra factor of $x$.` },
          { expr: mul(a, exp(x)), mistake: '$e^{x}$ is the integral of $e^{x}$, not of $\\frac{1}{x}$.' },
        ],
        steps: [
          'Recall that $\\int \\frac{1}{x}\\,dx = \\ln|x|$, the one power that the power rule cannot handle.',
          `$\\int \\frac{${a}}{x}\\,dx = ${a}\\int \\frac{1}{x}\\,dx$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },

  // ∫ (e^x + a/x) dx
  {
    id: 'i-exp-plus-ln',
    kind: 'integral',
    level: 'easy',
    topic: 'i-exp-ln',
    build(r) {
      const a = r.int(2, 9);
      const f = add(exp(x), div(a, x));
      const answer = add(exp(x), mul(a, lnabs(x)));
      return {
        f,
        answer,
        wrong: [
          { expr: add(exp(x), div(-a, pow(x, 2))), mistake: `The $\\frac{${a}}{x}$ term was differentiated instead of integrated. Its integral is $${tex(mul(a, lnabs(x)))}$.` },
          { expr: add(exp(x), div(lnabs(x), a)), mistake: `The constant $${a}$ multiplies $\\ln|x|$; it does not divide it.` },
          { expr: add(div(exp(add(x, 1)), add(x, 1)), mul(a, lnabs(x))), mistake: '$e^{x}$ is not a power of $x$, so the power rule does not apply. Its integral is $e^{x}$ itself.' },
          { expr: add(exp(x), div(-a, mul(2, pow(x, 2)))), mistake: 'The power rule fails for $x^{-1}$, since it would divide by zero. The integral of $\\frac{1}{x}$ is $\\ln|x|$.' },
          { expr: add(mul(x, exp(x)), mul(a, lnabs(x))), mistake: 'The integral of $e^{x}$ is $e^{x}$. No factor of $x$ appears.' },
        ],
        steps: [
          'Integrate term by term: $\\int e^{x}\\,dx = e^{x}$ and $\\int \\frac{1}{x}\\,dx = \\ln|x|$.',
          `$\\int \\left(${tex(f)}\\right)\\,dx = ${tex(exp(x))} + ${tex(mul(a, lnabs(x)))}$`,
          `$= ${tex(answer)} + C$`,
        ],
      };
    },
  },
];
