// Derivative templates, hard level: inverse trig and combined rules.
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, csc, cot, exp, ln, arcsin, arctan, sqrt, tex } from '../expr.js';

export default [
  // d/dx of arcsin(ax)
  {
    id: 'd-inverse-trig-arcsin-linear',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-inverse-trig',
    domain: [0.02, 0.18],   // keeps |ax| below 1
    build(r) {
      const a = r.int(2, 5);
      const inner = mul(a, x);
      const root = sqrt(sub(1, mul(a * a, pow(x, 2))));
      const answer = div(a, root);
      return {
        f: arcsin(inner),
        answer,
        wrong: [
          { expr: div(1, root), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: div(a, sqrt(sub(1, mul(a, pow(x, 2))))), mistake: `The whole of $u = ${tex(inner)}$ is squared: $u^{2} = ${a * a}x^{2}$, not $${a}x^{2}$.` },
          { expr: div(a, add(1, mul(a * a, pow(x, 2)))), mistake: 'That is the pattern for $\\arctan$. The derivative of $\\arcsin(u)$ has $\\sqrt{1 - u^{2}}$ underneath.' },
          { expr: div(-a, root), mistake: 'That is the derivative of $\\arccos$, not $\\arcsin$.' },
          { expr: div(a, sub(1, mul(a * a, pow(x, 2)))), mistake: 'The square root has been forgotten: the denominator is $\\sqrt{1 - u^{2}}$.' },
        ],
        steps: [
          `Use $\\frac{d}{dx}\\arcsin(u) = \\frac{1}{\\sqrt{1 - u^{2}}}\\cdot\\frac{du}{dx}$ with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          `$u^{2} = ${tex(mul(a * a, pow(x, 2)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of arctan(ax)
  {
    id: 'd-inverse-trig-arctan-linear',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const inner = mul(a, x);
      const v = add(1, mul(a * a, pow(x, 2)));
      const answer = div(a, v);
      return {
        f: arctan(inner),
        answer,
        wrong: [
          { expr: div(1, v), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: div(a, add(1, mul(a, pow(x, 2)))), mistake: `The whole of $u = ${tex(inner)}$ is squared: $u^{2} = ${a * a}x^{2}$, not $${a}x^{2}$.` },
          { expr: div(-a, v), mistake: 'That is the derivative of $\\operatorname{arccot}$, not $\\arctan$.' },
          { expr: div(a, sub(1, mul(a * a, pow(x, 2)))), mistake: 'The denominator is $1 + u^{2}$: there is a plus sign, not a minus.' },
          { expr: div(1, mul(a, v)), mistake: `The chain rule multiplies by $\\frac{du}{dx} = ${a}$; it does not divide by it.` },
        ],
        steps: [
          `Use $\\frac{d}{dx}\\arctan(u) = \\frac{1}{1 + u^{2}}\\cdot\\frac{du}{dx}$ with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          `$u^{2} = ${tex(mul(a * a, pow(x, 2)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of a·x·arctan(x)
  {
    id: 'd-inverse-trig-x-arctan',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-inverse-trig',
    build(r) {
      const a = r.int(2, 9);
      const v = add(1, pow(x, 2));
      const first = mul(a, arctan(x));
      const second = div(mul(a, x), v);
      const answer = add(first, second);
      return {
        f: mul(a, x, arctan(x)),
        answer,
        wrong: [
          { expr: div(a, v), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: first, mistake: 'Only the first term of the product rule: the term with the derivative of $\\arctan(x)$ is missing.' },
          { expr: second, mistake: 'Only the second term of the product rule: the term with the derivative of $x$ is missing.' },
          { expr: sub(first, second), mistake: 'Sign error: the product rule adds the two terms, $u\'v + uv\'$.' },
          { expr: add(first, div(a, v)), mistake: `The second term is $${a}x\\cdot\\frac{1}{1 + x^{2}}$: the factor $x$ was dropped.` },
        ],
        steps: [
          `Product rule with $u = ${a}x$ and $v = \\arctan(x)$: $\\frac{du}{dx} = ${a}$ and $\\frac{dv}{dx} = \\frac{1}{1 + x^{2}}$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(first)} + ${tex(second)}$`,
        ],
      };
    },
  },

  // d/dx of arctan(x/a)
  {
    id: 'd-inverse-trig-arctan-over-a',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const squareOver = div(pow(x, 2), a * a);
      const answer = div(a, add(pow(x, 2), a * a));
      return {
        f: arctan(div(x, a)),
        answer,
        wrong: [
          { expr: div(1, add(1, squareOver)), mistake: `The chain rule factor is missing: multiply by the derivative of $\\frac{x}{${a}}$, which is $\\frac{1}{${a}}$.` },
          { expr: div(1, mul(a, add(1, pow(x, 2)))), mistake: `The whole of $u = \\frac{x}{${a}}$ is squared: $u^{2} = \\frac{x^{2}}{${a * a}}$.` },
          { expr: div(1, add(pow(x, 2), a * a)), mistake: `The numerator is $${a}$, not 1: $\\frac{1}{${a}}\\cdot\\frac{${a * a}}{${a * a} + x^{2}} = \\frac{${a}}{${a * a} + x^{2}}$.` },
          { expr: div(a, sub(a * a, pow(x, 2))), mistake: 'The denominator is $1 + u^{2}$: there is a plus sign, not a minus.' },
          { expr: mul(a, div(1, add(1, squareOver))), mistake: `The chain rule multiplies by $\\frac{du}{dx} = \\frac{1}{${a}}$; here it was multiplied by $${a}$ instead.` },
        ],
        steps: [
          `Use $\\frac{d}{dx}\\arctan(u) = \\frac{1}{1 + u^{2}}\\cdot\\frac{du}{dx}$ with $u = \\frac{x}{${a}}$, so $\\frac{du}{dx} = \\frac{1}{${a}}$.`,
          `$\\frac{1}{1 + \\frac{x^{2}}{${a * a}}}\\cdot\\frac{1}{${a}} = \\frac{${a * a}}{${a * a} + x^{2}}\\cdot\\frac{1}{${a}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of arcsin(x/a)
  {
    id: 'd-inverse-trig-arcsin-over-a',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-inverse-trig',
    build(r) {
      const a = r.int(2, 6);
      const root = sqrt(sub(a * a, pow(x, 2)));
      const answer = div(1, root);
      return {
        f: arcsin(div(x, a)),
        answer,
        wrong: [
          { expr: div(1, mul(a, root)), mistake: `The factor $\\frac{1}{${a}}$ has been applied twice: $\\frac{1}{\\sqrt{1 - x^{2}/${a * a}}} = \\frac{${a}}{\\sqrt{${a * a} - x^{2}}}$, and $\\frac{1}{${a}}$ then cancels the $${a}$.` },
          { expr: div(1, sqrt(sub(1, div(pow(x, 2), a * a)))), mistake: `The chain rule factor is missing: multiply by the derivative of $\\frac{x}{${a}}$, which is $\\frac{1}{${a}}$.` },
          { expr: div(1, sqrt(add(a * a, pow(x, 2)))), mistake: `The sign inside the root is wrong: $1 - u^{2}$ leads to $${a * a} - x^{2}$, not $${a * a} + x^{2}$.` },
          { expr: div(1, sqrt(sub(a, pow(x, 2)))), mistake: `The whole of $u = \\frac{x}{${a}}$ is squared, so the number is $${a * a}$, not $${a}$.` },
          { expr: div(-1, root), mistake: 'That is the derivative of $\\arccos$, not $\\arcsin$.' },
        ],
        steps: [
          `Use $\\frac{d}{dx}\\arcsin(u) = \\frac{1}{\\sqrt{1 - u^{2}}}\\cdot\\frac{du}{dx}$ with $u = \\frac{x}{${a}}$, so $\\frac{du}{dx} = \\frac{1}{${a}}$.`,
          `$\\frac{1}{\\sqrt{1 - \\frac{x^{2}}{${a * a}}}}\\cdot\\frac{1}{${a}} = \\frac{${a}}{\\sqrt{${a * a} - x^{2}}}\\cdot\\frac{1}{${a}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of e^(ax)·sin(bx)
  {
    id: 'd-combined-exp-sin',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-combined',
    build(r) {
      const a = r.int(2, 4);
      const b = r.pick([2, 3, 4, 5].filter((v) => v !== a));
      const e = exp(mul(a, x));
      const s = sin(mul(b, x));
      const c = cos(mul(b, x));
      const answer = mul(add(mul(a, s), mul(b, c)), e);
      return {
        f: mul(e, s),
        answer,
        wrong: [
          { expr: mul(add(mul(a, s), mul(-b, c)), e), mistake: 'Sign error: the product rule adds the two terms, and the derivative of $\\sin$ is $+\\cos$.' },
          { expr: mul(add(mul(a, s), c), e), mistake: `The chain rule factor is missing: the derivative of $\\sin(${b}x)$ is $${b}\\cos(${b}x)$.` },
          { expr: mul(add(s, mul(b, c)), e), mistake: `The chain rule factor is missing: the derivative of $e^{${a}x}$ is $${a}e^{${a}x}$.` },
          { expr: mul(a * b, c, e), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: mul(add(mul(b, s), mul(a, c)), e), mistake: `The chain rule factors are swapped: $${a}$ belongs with $\\sin(${b}x)$ and $${b}$ with $\\cos(${b}x)$.` },
        ],
        steps: [
          `Product rule with $u = ${tex(e)}$ and $v = ${tex(s)}$: $\\frac{du}{dx} = ${tex(mul(a, e))}$ and $\\frac{dv}{dx} = ${tex(mul(b, c))}$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(add(mul(a, e, s), mul(b, e, c)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of x·e^(−ax²)
  {
    id: 'd-combined-x-exp-gaussian',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-combined',
    build(r) {
      const a = r.int(1, 5);
      const inner = mul(-a, pow(x, 2));
      const e = exp(inner);
      const answer = mul(add(1, mul(-2 * a, pow(x, 2))), e);
      return {
        f: mul(x, e),
        answer,
        wrong: [
          { expr: mul(add(1, mul(2 * a, pow(x, 2))), e), mistake: `The derivative of $${tex(inner)}$ is $${tex(mul(-2 * a, x))}$: it is negative.` },
          { expr: mul(add(1, mul(-a, pow(x, 2))), e), mistake: `The derivative of $${tex(inner)}$ is $${tex(mul(-2 * a, x))}$: the factor 2 from $x^{2}$ is missing.` },
          { expr: mul(-2 * a, pow(x, 2), e), mistake: 'Only the second term of the product rule: the term with the derivative of $x$ is missing.' },
          { expr: mul(-2 * a, x, e), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: mul(add(1, mul(-2 * a, x)), e), mistake: `The second term is $x\\cdot(${tex(mul(-2 * a, x))})e^{${tex(inner)}}$: the factor $x$ was forgotten.` },
        ],
        steps: [
          `Product rule with $u = x$ and $v = ${tex(e)}$: $\\frac{du}{dx} = 1$ and, by the chain rule, $\\frac{dv}{dx} = ${tex(mul(-2 * a, x, e))}$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(add(e, mul(-2 * a, pow(x, 2), e)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of ln(sin(ax)) or ln(cos(ax))
  {
    id: 'd-combined-ln-trig',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-combined',
    domain: [0.05, 0.2],   // keeps ax inside (0, π/2)
    build(r) {
      const a = r.int(2, 6);
      const isSin = r.chance();
      const [g, h, ratio, flipped, s] = isSin ? [sin, cos, cot, tan, 1] : [cos, sin, tan, cot, -1];
      const [gName, hName] = isSin ? ['sin', 'cos'] : ['cos', 'sin'];
      const inner = mul(a, x);
      const answer = mul(s * a, ratio(inner));
      return {
        f: ln(g(inner)),
        answer,
        wrong: [
          { expr: mul(s, ratio(inner)), mistake: `The chain rule factor is missing: the derivative of $\\${gName}(${tex(inner)})$ contains the factor $${a}$.` },
          { expr: mul(-s * a, ratio(inner)), mistake: isSin ? 'The derivative of $\\sin$ is $+\\cos$; there is no minus sign.' : 'The derivative of $\\cos$ is $-\\sin$; the minus sign is missing.' },
          { expr: mul(s * a, flipped(inner)), mistake: `The fraction is upside down: it is $\\frac{${isSin ? '' : '-'}\\${hName}}{\\${gName}}$.` },
          { expr: mul(a, div(1, g(inner))), mistake: `The derivative of $u = \\${gName}(${tex(inner)})$ is missing from the top: the result is $\\frac{1}{u}\\cdot\\frac{du}{dx}$.` },
          { expr: mul(s * a, h(inner)), mistake: 'The division by $u$ is missing: the derivative of $\\ln(u)$ is $\\frac{1}{u}\\cdot\\frac{du}{dx}$.' },
        ],
        steps: [
          `Use the chain rule with $u = \\${gName}(${tex(inner)})$, so $\\frac{du}{dx} = ${isSin ? '' : '-'}${a}\\${hName}(${tex(inner)})$.`,
          `$\\frac{d}{dx}\\ln(u) = \\frac{1}{u}\\cdot\\frac{du}{dx} = \\frac{${isSin ? '' : '-'}${a}\\${hName}(${tex(inner)})}{\\${gName}(${tex(inner)})}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of sin²(ax) or cos²(ax)
  {
    id: 'd-combined-trig-squared',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-combined',
    build(r) {
      const a = r.int(2, 6);
      const isSin = r.chance();
      const [g, h, s] = isSin ? [sin, cos, 1] : [cos, sin, -1];
      const [gName, hName] = isSin ? ['sin', 'cos'] : ['cos', 'sin'];
      const inner = mul(a, x);
      const answer = mul(2 * s * a, g(inner), h(inner));
      return {
        f: pow(g(inner), 2),
        answer,
        wrong: [
          { expr: mul(2 * s, g(inner), h(inner)), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(2 * s * a, g(inner)), mistake: `The derivative of the inside function $\\${gName}(${tex(inner)})$ is missing: it is $${isSin ? '' : '-'}${a}\\${hName}(${tex(inner)})$.` },
          { expr: mul(-2 * s * a, g(inner), h(inner)), mistake: isSin ? 'The derivative of $\\sin$ is $+\\cos$; there is no minus sign.' : 'The derivative of $\\cos$ is $-\\sin$; the minus sign is missing.' },
          { expr: mul(s * a, g(inner), h(inner)), mistake: 'The power rule brings the exponent 2 down in front; it is missing.' },
          { expr: mul(2 * s * a, g(x), h(x)), mistake: `The inside must stay as $${tex(inner)}$ in both factors.` },
        ],
        steps: [
          `Use the chain rule twice. The outer function is $u^{2}$ with $u = \\${gName}(${tex(inner)})$, and $\\frac{du}{dx} = ${isSin ? '' : '-'}${a}\\${hName}(${tex(inner)})$.`,
          `$\\frac{d}{dx}u^{2} = 2u\\cdot\\frac{du}{dx} = 2\\${gName}(${tex(inner)})\\cdot ${isSin ? '' : '(-'}${a}\\${hName}(${tex(inner)})${isSin ? '' : ')'}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of sqrt(a² − x²)
  {
    id: 'd-combined-sqrt-circle',
    kind: 'derivative',
    level: 'hard',
    topic: 'd-combined',
    build(r) {
      const a = r.int(2, 9);
      const u = sub(a * a, pow(x, 2));
      const answer = div(neg(x), sqrt(u));
      return {
        f: sqrt(u),
        answer,
        wrong: [
          { expr: div(x, sqrt(u)), mistake: `The derivative of $${tex(u)}$ is $-2x$: the minus sign is missing.` },
          { expr: div(1, mul(2, sqrt(u))), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(u)}$, which is $-2x$.` },
          { expr: div(mul(-2, x), sqrt(u)), mistake: 'The 2 from $-2x$ cancels with the $2$ in $\\frac{1}{2\\sqrt{u}}$.' },
          { expr: div(neg(x), u), mistake: 'The square root stays in the denominator: the exponent becomes $-\\frac{1}{2}$, not $-1$.' },
          { expr: div(neg(x), sqrt(add(a * a, pow(x, 2)))), mistake: `The sign inside the root must stay as in $${tex(u)}$.` },
        ],
        steps: [
          `Write $\\sqrt{u} = u^{1/2}$ with $u = ${tex(u)}$, so $\\frac{du}{dx} = -2x$.`,
          '$\\frac{d}{dx}u^{1/2} = \\frac{1}{2\\sqrt{u}}\\cdot\\frac{du}{dx} = \\frac{-2x}{2\\sqrt{u}}$',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },
];
