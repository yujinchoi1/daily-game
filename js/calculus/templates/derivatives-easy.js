// Derivative templates, easy level: power rule, basic trig, exponentials and logs.
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, csc, cot, exp, ln, sqrt, tex } from '../expr.js';

export default [
  // d/dx of a·x^n
  {
    id: 'd-power-single',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-power',
    build(r) {
      const a = r.int(2, 9);
      const n = r.int(3, 7);
      const answer = mul(a * n, pow(x, n - 1));
      return {
        f: mul(a, pow(x, n)),
        answer,
        wrong: [
          { expr: mul(a, pow(x, n - 1)), mistake: `The exponent $${n}$ must also be multiplied in front: $\\frac{d}{dx}x^{${n}} = ${n}x^{${n - 1}}$.` },
          { expr: mul(a * n, pow(x, n)), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
          { expr: mul(n, pow(x, n - 1)), mistake: `The constant factor $${a}$ stays in front when differentiating.` },
          { expr: mul(frac(a, n + 1), pow(x, n + 1)), mistake: 'That is the integral, not the derivative: the exponent goes down, not up.' },
          { expr: mul(a * n, pow(x, n - 2)), mistake: 'The exponent should drop by exactly one, not two.' },
        ],
        steps: [
          `The constant ${a} stays in front, and the power rule gives $\\frac{d}{dx}x^{${n}} = ${n}x^{${n - 1}}$.`,
          `$${a}\\cdot ${n}x^{${n - 1}} = ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·x^n + b·x² + c·x
  {
    id: 'd-power-poly',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-power',
    build(r) {
      const n = r.int(4, 6);
      const a = r.int(2, 6);
      const b = r.pick([-1, 1]) * r.int(2, 6);
      const c = r.pick([-1, 1]) * r.int(2, 9);
      const lead = mul(a * n, pow(x, n - 1));
      const answer = add(lead, mul(2 * b, x), c);
      return {
        f: add(mul(a, pow(x, n)), mul(b, pow(x, 2)), mul(c, x)),
        answer,
        wrong: [
          { expr: add(mul(a, pow(x, n - 1)), mul(2 * b, x), c), mistake: `In the first term the exponent $${n}$ must be multiplied in front.` },
          { expr: add(lead, mul(b, x), c), mistake: `The derivative of $${tex(mul(b, pow(x, 2)))}$ is $${tex(mul(2 * b, x))}$: the exponent 2 comes down as a factor.` },
          { expr: add(lead, mul(2 * b, x)), mistake: `The derivative of $${tex(mul(c, x))}$ is $${c}$, not 0.` },
          { expr: add(lead, mul(2 * b, x), mul(c, x)), mistake: `The derivative of $${tex(mul(c, x))}$ is the number $${c}$: the $x$ disappears.` },
          { expr: add(mul(a * n, pow(x, n - 2)), mul(2 * b, x), c), mistake: 'The exponent should drop by exactly one, not two.' },
        ],
        steps: [
          'Differentiate each term with the power rule, $\\frac{d}{dx}x^{k} = kx^{k-1}$.',
          `$\\frac{d}{dx}\\left(${tex(mul(a, pow(x, n)))}\\right) = ${tex(lead)}$, $\\frac{d}{dx}\\left(${tex(mul(b, pow(x, 2)))}\\right) = ${tex(mul(2 * b, x))}$, $\\frac{d}{dx}\\left(${tex(mul(c, x))}\\right) = ${c}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a/x^n
  {
    id: 'd-power-negative',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-power',
    build(r) {
      const a = r.int(2, 9);
      const n = r.int(2, 5);
      const answer = div(-a * n, pow(x, n + 1));
      return {
        f: div(a, pow(x, n)),
        answer,
        wrong: [
          { expr: div(a * n, pow(x, n + 1)), mistake: `Sign error: the exponent is $-${n}$, so the factor in front is negative.` },
          { expr: div(-a * n, pow(x, n - 1)), mistake: `The exponent $-${n}$ becomes $-${n + 1}$, not $-${n - 1}$: subtracting one makes it more negative.` },
          { expr: div(-a, pow(x, n + 1)), mistake: `The exponent $-${n}$ must be multiplied in front as well.` },
          { expr: mul(-a * n, pow(x, n - 1)), mistake: `The power of $x$ is negative: $\\frac{1}{x^{${n}}} = x^{-${n}}$, and it stays in the denominator after differentiating.` },
          { expr: div(-a * n, pow(x, n)), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
        ],
        steps: [
          `Write it as a power: $${tex(div(a, pow(x, n)))} = ${a}x^{-${n}}$.`,
          `Power rule: $${a}\\cdot(-${n})x^{-${n + 1}} = -${a * n}x^{-${n + 1}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·√x
  {
    id: 'd-power-sqrt',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-power',
    build(r) {
      const a = r.int(2, 9);
      const answer = mul(frac(a, 2), div(1, sqrt(x)));
      return {
        f: mul(a, sqrt(x)),
        answer,
        wrong: [
          { expr: mul(a, div(1, sqrt(x))), mistake: 'The exponent $\\frac{1}{2}$ must be multiplied in front, giving $\\frac{1}{2}x^{-1/2}$.' },
          { expr: mul(frac(a, 2), sqrt(x)), mistake: 'The new exponent is $\\frac{1}{2} - 1 = -\\frac{1}{2}$, so $\\sqrt{x}$ belongs in the denominator.' },
          { expr: mul(frac(-a, 2), div(1, sqrt(x))), mistake: 'The sign is wrong: the factor in front is $+\\frac{1}{2}$; only the exponent becomes negative.' },
          { expr: div(1, mul(2, sqrt(x))), mistake: `The constant factor $${a}$ stays in front when differentiating.` },
          { expr: mul(frac(a, 2), div(1, x)), mistake: 'Subtracting one from $\\frac{1}{2}$ gives $-\\frac{1}{2}$, which is $\\frac{1}{\\sqrt{x}}$, not $\\frac{1}{x}$.' },
        ],
        steps: [
          `Write the root as a power: $${a}\\sqrt{x} = ${a}x^{1/2}$.`,
          `Power rule: $${a}\\cdot\\frac{1}{2}x^{-1/2} = \\frac{${a}}{2}x^{-1/2}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·x^(n/2) for odd n
  {
    id: 'd-power-fractional',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-power',
    build(r) {
      const n = r.pick([3, 5, 7]);
      const a = r.int(2, 6);
      const p = `\\frac{${n}}{2}`;
      const answer = mul(frac(a * n, 2), pow(x, frac(n - 2, 2)));
      return {
        f: mul(a, pow(x, frac(n, 2))),
        answer,
        wrong: [
          { expr: mul(frac(a * n, 2), pow(x, frac(n + 2, 2))), mistake: `The exponent goes down by one, from $${p}$ to $${tex(frac(n - 2, 2))}$, not up.` },
          { expr: mul(a, pow(x, frac(n - 2, 2))), mistake: `The exponent $${p}$ must be multiplied in front.` },
          { expr: mul(a * n, pow(x, frac(n - 2, 2))), mistake: `The factor in front is the whole exponent $${p}$, not just its numerator $${n}$.` },
          { expr: mul(frac(a * n, 2), pow(x, frac(n - 1, 2))), mistake: `One was subtracted from the numerator only. Subtract one from the whole exponent: $${p} - 1 = ${tex(frac(n - 2, 2))}$.` },
          { expr: mul(frac(2 * a, n), pow(x, frac(n - 2, 2))), mistake: `The exponent was divided into the coefficient instead of multiplied: the factor is $${p}$, not $\\frac{2}{${n}}$.` },
        ],
        steps: [
          `Power rule: bring the exponent $${p}$ down and subtract one from it.`,
          `$${p} - 1 = ${tex(frac(n - 2, 2))}$, so the derivative is $${a}\\cdot${p}\\,x^{${tex(frac(n - 2, 2))}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·sin(x) + b·cos(x)
  {
    id: 'd-trig-sin-cos',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-trig',
    build(r) {
      const a = r.int(2, 9);
      const b = r.pick([-1, 1]) * r.int(2, 9);
      const answer = add(mul(a, cos(x)), mul(-b, sin(x)));
      return {
        f: add(mul(a, sin(x)), mul(b, cos(x))),
        answer,
        wrong: [
          { expr: add(mul(a, cos(x)), mul(b, sin(x))), mistake: 'The derivative of $\\cos(x)$ is $-\\sin(x)$; the minus sign is missing.' },
          { expr: add(mul(-a, cos(x)), mul(-b, sin(x))), mistake: 'The derivative of $\\sin(x)$ is $+\\cos(x)$; the minus sign belongs only to the derivative of $\\cos(x)$.' },
          { expr: add(mul(-a, cos(x)), mul(b, sin(x))), mistake: 'Both signs are the wrong way round: $\\frac{d}{dx}\\sin(x) = \\cos(x)$ and $\\frac{d}{dx}\\cos(x) = -\\sin(x)$.' },
          { expr: add(mul(a, sin(x)), mul(-b, cos(x))), mistake: 'The functions must change: $\\sin$ becomes $\\cos$ and $\\cos$ becomes $-\\sin$.' },
          { expr: mul(a, cos(x)), mistake: `The term $${tex(mul(b, cos(x)))}$ is not a constant, so its derivative is not 0.` },
        ],
        steps: [
          'Use $\\frac{d}{dx}\\sin(x) = \\cos(x)$ and $\\frac{d}{dx}\\cos(x) = -\\sin(x)$.',
          `$${a}\\cos(x) + ${b < 0 ? `(${b})` : b}\\cdot(-\\sin(x))$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·tan(x) + b·x
  {
    id: 'd-trig-tan',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-trig',
    build(r) {
      const a = r.int(2, 9);
      const b = r.pick([-1, 1]) * r.int(2, 9);
      const answer = add(mul(a, pow(sec(x), 2)), b);
      return {
        f: add(mul(a, tan(x)), mul(b, x)),
        answer,
        wrong: [
          { expr: add(mul(a, sec(x)), b), mistake: 'The derivative of $\\tan(x)$ is $\\sec^{2}(x)$, not $\\sec(x)$.' },
          { expr: add(mul(a, sec(x), tan(x)), b), mistake: 'That is the derivative of $\\sec(x)$, not $\\tan(x)$.' },
          { expr: add(mul(-a, pow(csc(x), 2)), b), mistake: 'That is the derivative of $\\cot(x)$, not $\\tan(x)$.' },
          { expr: mul(a, pow(sec(x), 2)), mistake: `The derivative of $${tex(mul(b, x))}$ is $${b}$; the term cannot be dropped.` },
          { expr: add(mul(a, pow(sec(x), 2)), mul(b, x)), mistake: `The term $${tex(mul(b, x))}$ must be differentiated too: its derivative is $${b}$.` },
        ],
        steps: [
          'Use $\\frac{d}{dx}\\tan(x) = \\sec^{2}(x)$ and $\\frac{d}{dx}x = 1$.',
          `$${a}\\sec^{2}(x) + ${b < 0 ? `(${b})` : b}\\cdot 1$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·sec(x) + b·tan(x)
  {
    id: 'd-trig-sec',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-trig',
    build(r) {
      const a = r.int(2, 8);
      const b = r.pick([-1, 1]) * r.int(2, 8);
      const first = mul(a, sec(x), tan(x));
      const answer = add(first, mul(b, pow(sec(x), 2)));
      return {
        f: add(mul(a, sec(x)), mul(b, tan(x))),
        answer,
        wrong: [
          { expr: add(first, mul(b, sec(x))), mistake: 'The derivative of $\\tan(x)$ is $\\sec^{2}(x)$, not $\\sec(x)$.' },
          { expr: add(mul(a, pow(sec(x), 2)), mul(b, sec(x), tan(x))), mistake: 'The two derivatives are swapped: $\\sec(x)$ gives $\\sec(x)\\tan(x)$ and $\\tan(x)$ gives $\\sec^{2}(x)$.' },
          { expr: add(mul(-a, csc(x), cot(x)), mul(b, pow(sec(x), 2))), mistake: 'That is the derivative of $\\csc(x)$, not $\\sec(x)$.' },
          { expr: add(first, mul(-b, pow(csc(x), 2))), mistake: 'That is the derivative of $\\cot(x)$, not $\\tan(x)$.' },
          { expr: add(first, mul(-b, pow(sec(x), 2))), mistake: 'The derivative of $\\tan(x)$ is $+\\sec^{2}(x)$; there is no minus sign.' },
        ],
        steps: [
          'Use $\\frac{d}{dx}\\sec(x) = \\sec(x)\\tan(x)$ and $\\frac{d}{dx}\\tan(x) = \\sec^{2}(x)$.',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·e^x + b·ln(x)
  {
    id: 'd-exp-ln-e-ln',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-exp-ln',
    build(r) {
      const a = r.int(2, 9);
      const b = r.pick([-1, 1]) * r.int(2, 9);
      const answer = add(mul(a, exp(x)), div(b, x));
      return {
        f: add(mul(a, exp(x)), mul(b, ln(x))),
        answer,
        wrong: [
          { expr: add(mul(a, x, exp(sub(x, 1))), div(b, x)), mistake: 'The power rule does not apply to $e^{x}$: it is its own derivative.' },
          { expr: add(mul(a, exp(x)), mul(b, ln(x))), mistake: `The term $${tex(mul(b, ln(x)))}$ also has to be differentiated: $\\frac{d}{dx}\\ln(x) = \\frac{1}{x}$.` },
          { expr: add(mul(a, exp(x)), div(-b, pow(x, 2))), mistake: 'That is the derivative of $\\frac{1}{x}$. The derivative of $\\ln(x)$ is $\\frac{1}{x}$.' },
          { expr: add(mul(a, exp(x)), div(1, x)), mistake: `The constant factor $${b}$ stays in front of $\\frac{1}{x}$.` },
          { expr: add(mul(a, exp(x)), div(-b, x)), mistake: 'Sign error: the derivative of $\\ln(x)$ is $+\\frac{1}{x}$.' },
        ],
        steps: [
          'Use $\\frac{d}{dx}e^{x} = e^{x}$ and $\\frac{d}{dx}\\ln(x) = \\frac{1}{x}$.',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·ln(x) + b·x^n
  {
    id: 'd-exp-ln-ln-power',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-exp-ln',
    build(r) {
      const a = r.int(2, 9);
      const b = r.pick([-1, 1]) * r.int(2, 6);
      const n = r.int(2, 5);
      const power = mul(b * n, pow(x, n - 1));
      const answer = add(div(a, x), power);
      return {
        f: add(mul(a, ln(x)), mul(b, pow(x, n))),
        answer,
        wrong: [
          { expr: add(mul(a, ln(x)), power), mistake: `The term $${tex(mul(a, ln(x)))}$ also has to be differentiated: $\\frac{d}{dx}\\ln(x) = \\frac{1}{x}$.` },
          { expr: add(div(1, x), power), mistake: `The constant factor $${a}$ stays in front of $\\frac{1}{x}$.` },
          { expr: add(div(-a, pow(x, 2)), power), mistake: 'That is the derivative of $\\frac{1}{x}$. The derivative of $\\ln(x)$ is $\\frac{1}{x}$.' },
          { expr: add(div(a, x), mul(b, pow(x, n - 1))), mistake: `The exponent $${n}$ must be multiplied in front in the power rule.` },
          { expr: add(div(a, x), mul(b * n, pow(x, n))), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
        ],
        steps: [
          'Use $\\frac{d}{dx}\\ln(x) = \\frac{1}{x}$ for the first term and the power rule for the second.',
          `$\\frac{d}{dx}${tex(mul(a, ln(x)))} = ${tex(div(a, x))}$, $\\frac{d}{dx}${tex(mul(b, pow(x, n)))} = ${tex(power)}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·e^x + b·x^n
  {
    id: 'd-exp-ln-e-power',
    kind: 'derivative',
    level: 'easy',
    topic: 'd-exp-ln',
    build(r) {
      const a = r.int(2, 9);
      const b = r.pick([-1, 1]) * r.int(2, 7);
      const n = r.int(2, 5);
      const power = mul(b * n, pow(x, n - 1));
      const answer = add(mul(a, exp(x)), power);
      return {
        f: add(mul(a, exp(x)), mul(b, pow(x, n))),
        answer,
        wrong: [
          { expr: add(mul(a, x, exp(sub(x, 1))), power), mistake: 'The power rule does not apply to $e^{x}$: it is its own derivative.' },
          { expr: add(mul(a, exp(x)), mul(b, pow(x, n - 1))), mistake: `The exponent $${n}$ must be multiplied in front in the power rule.` },
          { expr: add(mul(a, exp(x)), mul(b * n, pow(x, n))), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
          { expr: add(mul(a, exp(x)), mul(frac(b, n + 1), pow(x, n + 1))), mistake: 'That is the integral of the second term, not its derivative.' },
          { expr: mul(a, exp(x)), mistake: `The term $${tex(mul(b, pow(x, n)))}$ also has to be differentiated.` },
        ],
        steps: [
          'Use $\\frac{d}{dx}e^{x} = e^{x}$ and the power rule $\\frac{d}{dx}x^{k} = kx^{k-1}$.',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },
];
