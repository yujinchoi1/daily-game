// Derivative templates, medium level: chain, product and quotient rules.
// How templates work is explained in index.js.

import { x, add, sub, neg, mul, div, pow, frac, sin, cos, tan, sec, csc, cot, exp, ln, sqrt, tex } from '../expr.js';

export default [
  {
    id: 'd-chain-tan-linear',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    domain: [0.05, 0.2],   // keeps ax well short of π/2, where tan blows up
    build(r) {
      const a = r.int(2, 6);
      const inner = mul(a, x);
      return {
        f: tan(inner),
        answer: mul(a, pow(sec(inner), 2)),
        wrong: [
          { expr: pow(sec(inner), 2), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(a, sec(inner)), mistake: 'The derivative of tan is sec squared, not sec.' },
          { expr: mul(a, pow(sec(x), 2)), mistake: `The inside must stay as $${tex(inner)}$: only the outside function is differentiated.` },
          { expr: mul(-a, pow(csc(inner), 2)), mistake: 'That is the derivative of cot, not tan.' },
          { expr: mul(a, sec(inner), tan(inner)), mistake: 'That is the derivative of sec, not tan.' },
        ],
        steps: [
          `Use the chain rule with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          `$\\frac{d}{dx}\\tan(u) = \\sec^{2}(u)\\cdot\\frac{du}{dx}$`,
          `$= ${tex(mul(a, pow(sec(inner), 2)))}$`,
        ],
      };
    },
  },

  // d/dx of sin(ax + b) or cos(ax + b)
  {
    id: 'd-chain-sin-cos-linear',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const a = r.int(2, 6);
      const b = r.nonZero(-7, 7);
      const isSin = r.chance();
      const [outer, other, s] = isSin ? [sin, cos, 1] : [cos, sin, -1];
      const [name, otherName] = isSin ? ['sin', 'cos'] : ['cos', 'sin'];
      const inner = add(mul(a, x), b);
      const answer = mul(s * a, other(inner));
      return {
        f: outer(inner),
        answer,
        wrong: [
          { expr: mul(s, other(inner)), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(-s * a, other(inner)), mistake: isSin ? 'The derivative of $\\sin$ is $+\\cos$; there is no minus sign.' : 'The derivative of $\\cos$ is $-\\sin$; the minus sign is missing.' },
          { expr: mul(s * a, other(mul(a, x))), mistake: `The inside must stay as $${tex(inner)}$: only the outside function is differentiated.` },
          { expr: mul(frac(s, a), other(inner)), mistake: `The chain rule multiplies by the derivative of the inside, $${a}$; it does not divide by it.` },
          { expr: mul(a, outer(inner)), mistake: `The function must change: the derivative of $\\${name}$ involves $\\${otherName}$.` },
        ],
        steps: [
          `Use the chain rule with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          `$\\frac{d}{dx}\\${name}(u) = ${isSin ? '' : '-'}\\${otherName}(u)\\cdot\\frac{du}{dx}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of (ax + b)^n
  {
    id: 'd-chain-power-linear',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const a = r.int(2, 5);
      const b = r.nonZero(-6, 6);
      const n = r.int(3, 6);
      const inner = add(mul(a, x), b);
      const answer = mul(a * n, pow(inner, n - 1));
      return {
        f: pow(inner, n),
        answer,
        wrong: [
          { expr: mul(n, pow(inner, n - 1)), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(a, pow(inner, n - 1)), mistake: `The exponent $${n}$ must be multiplied in front as well.` },
          { expr: mul(a * n, pow(inner, n)), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
          { expr: mul(a * n, pow(mul(a, x), n - 1)), mistake: `The bracket must stay as $${tex(inner)}$: the constant is part of the inside function.` },
          { expr: mul(frac(1, a * (n + 1)), pow(inner, n + 1)), mistake: 'That is the integral, not the derivative: the exponent goes down, not up.' },
        ],
        steps: [
          `Use the chain rule with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          `$\\frac{d}{dx}u^{${n}} = ${n}u^{${n - 1}}\\cdot\\frac{du}{dx}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of e^(a·x²)
  {
    id: 'd-chain-exp-quadratic',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const a = r.pick([-1, 1]) * r.int(2, 5);
      const inner = mul(a, pow(x, 2));
      const answer = mul(2 * a, x, exp(inner));
      return {
        f: exp(inner),
        answer,
        wrong: [
          { expr: exp(inner), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${tex(mul(2 * a, x))}$.` },
          { expr: mul(2 * a, exp(inner)), mistake: `The derivative of $${tex(inner)}$ is $${tex(mul(2 * a, x))}$, including the factor $x$.` },
          { expr: mul(2, x, exp(inner)), mistake: `The derivative of $${tex(inner)}$ is $${tex(mul(2 * a, x))}$: the constant $${a}$ stays as a factor.` },
          { expr: mul(a, x, exp(inner)), mistake: `The derivative of $x^{2}$ is $2x$; the factor 2 is missing.` },
          { expr: mul(a, pow(x, 2), exp(sub(inner, 1))), mistake: 'The power rule does not apply to $e^{u}$: it keeps its exponent.' },
        ],
        steps: [
          `Use the chain rule with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${tex(mul(2 * a, x))}$.`,
          '$\\frac{d}{dx}e^{u} = e^{u}\\cdot\\frac{du}{dx}$',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of ln(a·x² + b)
  {
    id: 'd-chain-ln-quadratic',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const a = r.int(2, 5);
      const b = r.int(1, 8);
      const inner = add(mul(a, pow(x, 2)), b);
      const top = mul(2 * a, x);
      const answer = div(top, inner);
      return {
        f: ln(inner),
        answer,
        wrong: [
          { expr: div(1, inner), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${tex(top)}$.` },
          { expr: top, mistake: `The derivative of $\\ln(u)$ is $\\frac{1}{u}\\cdot\\frac{du}{dx}$: the division by $u$ is missing.` },
          { expr: div(mul(2, x), inner), mistake: `The derivative of $${tex(inner)}$ is $${tex(top)}$: the constant $${a}$ stays as a factor.` },
          { expr: div(inner, top), mistake: 'The fraction is upside down: it is $\\frac{du/dx}{u}$, not $\\frac{u}{du/dx}$.' },
          { expr: div(mul(-2 * a, x), pow(inner, 2)), mistake: 'That is the derivative of $\\frac{1}{u}$. The derivative of $\\ln(u)$ is $\\frac{1}{u}\\cdot\\frac{du}{dx}$.' },
        ],
        steps: [
          `Use the chain rule with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${tex(top)}$.`,
          '$\\frac{d}{dx}\\ln(u) = \\frac{1}{u}\\cdot\\frac{du}{dx}$',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of sqrt(ax + b)
  {
    id: 'd-chain-sqrt-linear',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const a = r.int(2, 9);
      const b = r.int(1, 8);
      const inner = add(mul(a, x), b);
      const answer = mul(frac(a, 2), div(1, sqrt(inner)));
      return {
        f: sqrt(inner),
        answer,
        wrong: [
          { expr: mul(frac(1, 2), div(1, sqrt(inner))), mistake: `The chain rule factor is missing: multiply by the derivative of $${tex(inner)}$, which is $${a}$.` },
          { expr: mul(a, div(1, sqrt(inner))), mistake: 'The power $\\frac{1}{2}$ must be multiplied in front: the derivative of $\\sqrt{u}$ is $\\frac{1}{2\\sqrt{u}}$.' },
          { expr: mul(frac(a, 2), sqrt(inner)), mistake: 'The new exponent is $\\frac{1}{2} - 1 = -\\frac{1}{2}$, so the root belongs in the denominator.' },
          { expr: mul(frac(a, 2), div(1, inner)), mistake: 'The root stays: the exponent becomes $-\\frac{1}{2}$, not $-1$.' },
          { expr: mul(frac(-a, 2), div(1, sqrt(inner))), mistake: 'The sign is wrong: the factor in front is $+\\frac{1}{2}$; only the exponent becomes negative.' },
        ],
        steps: [
          `Write $\\sqrt{u} = u^{1/2}$ with $u = ${tex(inner)}$, so $\\frac{du}{dx} = ${a}$.`,
          '$\\frac{d}{dx}u^{1/2} = \\frac{1}{2}u^{-1/2}\\cdot\\frac{du}{dx}$',
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of sin^n(x) or cos^n(x)
  {
    id: 'd-chain-trig-power',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-chain',
    build(r) {
      const n = r.int(2, 5);
      const isSin = r.chance();
      const [g, h, s] = isSin ? [sin, cos, 1] : [cos, sin, -1];
      const [gName, hName] = isSin ? ['sin', 'cos'] : ['cos', 'sin'];
      const answer = mul(s * n, pow(g(x), n - 1), h(x));
      return {
        f: pow(g(x), n),
        answer,
        wrong: [
          { expr: mul(n, pow(g(x), n - 1)), mistake: `The chain rule factor is missing: multiply by the derivative of $\\${gName}(x)$, which is $${isSin ? '' : '-'}\\${hName}(x)$.` },
          { expr: mul(-s * n, pow(g(x), n - 1), h(x)), mistake: isSin ? 'The derivative of $\\sin(x)$ is $+\\cos(x)$; there is no minus sign.' : 'The derivative of $\\cos(x)$ is $-\\sin(x)$; the minus sign is missing.' },
          { expr: mul(s, pow(g(x), n - 1), h(x)), mistake: `The exponent $${n}$ must be multiplied in front, by the power rule.` },
          { expr: mul(s * n, pow(g(x), n), h(x)), mistake: 'The power rule lowers the exponent by one; here it was left unchanged.' },
          { expr: mul(s * n, pow(g(x), n - 2), h(x)), mistake: 'The exponent should drop by exactly one, not two.' },
        ],
        steps: [
          `Use the chain rule with $u = \\${gName}(x)$, so $\\frac{du}{dx} = ${isSin ? '' : '-'}\\${hName}(x)$.`,
          `$\\frac{d}{dx}u^{${n}} = ${n}u^{${n - 1}}\\cdot\\frac{du}{dx}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of x^n · e^(ax)
  {
    id: 'd-product-power-exp',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-product',
    build(r) {
      const n = r.int(2, 4);
      const a = r.pick([-1, 1]) * r.int(2, 4);
      const e = exp(mul(a, x));
      const lead = pow(x, n - 1);
      const answer = mul(lead, add(n, mul(a, x)), e);
      return {
        f: mul(pow(x, n), e),
        answer,
        wrong: [
          { expr: mul(n * a, lead, e), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: mul(lead, add(n, x), e), mistake: `The derivative of $e^{${tex(mul(a, x))}}$ is $${a}e^{${tex(mul(a, x))}}$: the chain rule factor is missing.` },
          { expr: mul(lead, sub(n, mul(a, x)), e), mistake: 'Sign error: the product rule adds the two terms, $u\'v + uv\'$.' },
          { expr: mul(pow(x, n), add(n, mul(a, x)), e), mistake: `The common factor taken out is $x^{${n - 1}}$, not $x^{${n}}$: the exponent was not lowered.` },
          { expr: mul(n, lead, e), mistake: 'Only the first term of the product rule: the term with the derivative of the exponential is missing.' },
        ],
        steps: [
          `Product rule with $u = x^{${n}}$ and $v = ${tex(e)}$: $\\frac{du}{dx} = ${tex(mul(n, lead))}$ and $\\frac{dv}{dx} = ${tex(mul(a, e))}$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(add(mul(n, lead, e), mul(a, pow(x, n), e)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of x^n · sin(x) or x^n · cos(x)
  {
    id: 'd-product-power-trig',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-product',
    build(r) {
      const n = r.int(2, 4);
      const isSin = r.chance();
      const [g, gp, s] = isSin ? [sin, cos, 1] : [cos, sin, -1];
      const [gName, gpName] = isSin ? ['sin', 'cos'] : ['cos', 'sin'];
      const lead = pow(x, n - 1);
      const answer = mul(lead, add(mul(n, g(x)), mul(s, x, gp(x))));
      return {
        f: mul(pow(x, n), g(x)),
        answer,
        wrong: [
          { expr: mul(n * s, lead, gp(x)), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: mul(lead, add(mul(n, g(x)), mul(-s, x, gp(x)))), mistake: `Sign error: the derivative of $\\${gName}(x)$ is $${isSin ? '' : '-'}\\${gpName}(x)$.` },
          { expr: mul(lead, add(mul(n, g(x)), mul(x, g(x)))), mistake: `The second term needs the derivative of $\\${gName}(x)$, which is $${isSin ? '' : '-'}\\${gpName}(x)$.` },
          { expr: mul(lead, add(g(x), mul(s, x, gp(x)))), mistake: `The derivative of $x^{${n}}$ is $${n}x^{${n - 1}}$: the factor $${n}$ is missing.` },
          { expr: mul(n, lead, g(x)), mistake: 'Only the first term of the product rule: the term with the derivative of the trig function is missing.' },
          { expr: mul(pow(x, n), add(mul(n, g(x)), mul(s, x, gp(x)))), mistake: 'The common factor taken out is $x^{' + (n - 1) + '}$, not $x^{' + n + '}$.' },
        ],
        steps: [
          `Product rule with $u = x^{${n}}$ and $v = \\${gName}(x)$: $\\frac{du}{dx} = ${tex(mul(n, lead))}$ and $\\frac{dv}{dx} = ${isSin ? '' : '-'}\\${gpName}(x)$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(mul(n, lead, g(x)))} ${isSin ? '+' : '-'} ${tex(mul(pow(x, n), gp(x)))}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of x^n · ln(x)
  {
    id: 'd-product-power-ln',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-product',
    build(r) {
      const n = r.int(2, 5);
      const lead = pow(x, n - 1);
      const answer = mul(lead, add(mul(n, ln(x)), 1));
      return {
        f: mul(pow(x, n), ln(x)),
        answer,
        wrong: [
          { expr: mul(n, pow(x, n - 2)), mistake: 'A product cannot be differentiated one factor at a time. Use $u\'v + uv\'$.' },
          { expr: mul(n, lead, ln(x)), mistake: `The second term is missing: $x^{${n}}\\cdot\\frac{1}{x} = x^{${n - 1}}$.` },
          { expr: mul(pow(x, n), add(mul(n, ln(x)), 1)), mistake: `After taking out the common factor $x^{${n - 1}}$, the exponent has been left at $${n}$.` },
          { expr: mul(n, lead, add(ln(x), 1)), mistake: `The second term is $x^{${n}}\\cdot\\frac{1}{x} = x^{${n - 1}}$ with no factor $${n}$.` },
          { expr: mul(lead, add(mul(n, ln(x)), div(1, x))), mistake: `The second term is $x^{${n}}\\cdot\\frac{1}{x} = x^{${n - 1}}$, so $x^{${n - 1}}$ taken out leaves 1, not $\\frac{1}{x}$.` },
        ],
        steps: [
          `Product rule with $u = x^{${n}}$ and $v = \\ln(x)$: $\\frac{du}{dx} = ${tex(mul(n, lead))}$ and $\\frac{dv}{dx} = \\frac{1}{x}$.`,
          '$\\frac{d}{dx}(uv) = \\frac{du}{dx}v + u\\frac{dv}{dx}$',
          `$= ${tex(mul(n, lead, ln(x)))} + x^{${n}}\\cdot\\frac{1}{x} = ${tex(mul(n, lead, ln(x)))} + ${tex(lead)}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of (ax + b)/(cx + d)
  {
    id: 'd-quotient-linear',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-quotient',
    build(r) {
      const a = r.int(2, 5);
      const b = r.nonZero(-6, 6);
      const c = r.int(2, 5);
      let d = r.int(1, 6);
      if (a * d === b * c) d += 1;
      const k = a * d - b * c;
      const top = add(mul(a, x), b);
      const v = add(mul(c, x), d);
      const answer = div(k, pow(v, 2));
      return {
        f: div(top, v),
        answer,
        wrong: [
          { expr: div(-k, pow(v, 2)), mistake: 'The numerator of the quotient rule is $u\'v - uv\'$, with the terms in this order.' },
          { expr: div(a * d + b * c, pow(v, 2)), mistake: 'The quotient rule subtracts: the numerator is $u\'v - uv\'$.' },
          { expr: div(k, v), mistake: 'The denominator of the quotient rule is $v^{2}$, not $v$.' },
          { expr: div(a, v), mistake: 'The numerator needs both terms, $u\'v - uv\'$; here the term $uv\'$ is missing.' },
          { expr: div(a * c, pow(v, 2)), mistake: 'A quotient cannot be differentiated by dividing the derivatives. Use $\\frac{u\'v - uv\'}{v^{2}}$.' },
        ],
        steps: [
          `Quotient rule with $u = ${tex(top)}$ and $v = ${tex(v)}$: $u' = ${a}$, $v' = ${c}$.`,
          '$\\frac{d}{dx}\\frac{u}{v} = \\frac{u\'v - uv\'}{v^{2}}$',
          `$= \\frac{${a}(${tex(v)}) - ${c}(${tex(top)})}{(${tex(v)})^{2}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of x/(x² + a)
  {
    id: 'd-quotient-x-over-quadratic',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-quotient',
    build(r) {
      const a = r.int(2, 9);
      const v = add(pow(x, 2), a);
      const answer = div(sub(a, pow(x, 2)), pow(v, 2));
      return {
        f: div(x, v),
        answer,
        wrong: [
          { expr: div(sub(pow(x, 2), a), pow(v, 2)), mistake: 'The numerator of the quotient rule is $u\'v - uv\'$, with the terms in this order.' },
          { expr: div(1, mul(2, x)), mistake: 'A quotient cannot be differentiated by dividing the derivatives. Use $\\frac{u\'v - uv\'}{v^{2}}$.' },
          { expr: div(sub(a, pow(x, 2)), v), mistake: 'The denominator of the quotient rule is $v^{2}$, not $v$.' },
          { expr: div(1, v), mistake: 'The numerator needs both terms, $u\'v - uv\'$; here the term $uv\'$ is missing.' },
          { expr: div(sub(v, mul(2, x)), pow(v, 2)), mistake: `In $uv'$ the factor $x$ was forgotten: $uv' = x\\cdot 2x = 2x^{2}$.` },
        ],
        steps: [
          `Quotient rule with $u = x$ and $v = ${tex(v)}$: $u' = 1$, $v' = 2x$.`,
          '$\\frac{d}{dx}\\frac{u}{v} = \\frac{u\'v - uv\'}{v^{2}}$',
          `$= \\frac{1\\cdot(${tex(v)}) - x\\cdot 2x}{(${tex(v)})^{2}}$`,
          `$= ${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of e^x / x^n
  {
    id: 'd-quotient-exp-over-power',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-quotient',
    build(r) {
      const n = r.int(2, 5);
      const answer = div(mul(add(x, -n), exp(x)), pow(x, n + 1));
      return {
        f: div(exp(x), pow(x, n)),
        answer,
        wrong: [
          { expr: div(mul(add(x, n), exp(x)), pow(x, n + 1)), mistake: 'The numerator is $u\'v - uv\'$, so the second term is subtracted.' },
          { expr: div(mul(add(x, -n), exp(x)), pow(x, 2 * n)), mistake: `The denominator is $v^{2} = x^{${2 * n}}$, but the common factor $x^{${n - 1}}$ cancels with the numerator, leaving $x^{${n + 1}}$.` },
          { expr: div(exp(x), mul(n, pow(x, n - 1))), mistake: 'A quotient cannot be differentiated by dividing the derivatives. Use $\\frac{u\'v - uv\'}{v^{2}}$.' },
          { expr: div(mul(sub(n, x), exp(x)), pow(x, n + 1)), mistake: 'The numerator of the quotient rule is $u\'v - uv\'$, with the terms in this order.' },
          { expr: div(mul(sub(x, 1), exp(x)), pow(x, n + 1)), mistake: `The derivative of $x^{${n}}$ is $${n}x^{${n - 1}}$: the factor $${n}$ is missing.` },
        ],
        steps: [
          `Quotient rule with $u = e^{x}$ and $v = x^{${n}}$: $u' = e^{x}$, $v' = ${tex(mul(n, pow(x, n - 1)))}$.`,
          '$\\frac{d}{dx}\\frac{u}{v} = \\frac{u\'v - uv\'}{v^{2}}$',
          `$= \\frac{x^{${n}}e^{x} - ${tex(mul(n, pow(x, n - 1)))}e^{x}}{x^{${2 * n}}}$`,
          `Cancel the common factor $x^{${n - 1}}$: $${tex(answer)}$`,
        ],
      };
    },
  },

  // d/dx of ln(x) / x^n
  {
    id: 'd-quotient-ln-over-power',
    kind: 'derivative',
    level: 'medium',
    topic: 'd-quotient',
    build(r) {
      const n = r.int(2, 5);
      const answer = div(sub(1, mul(n, ln(x))), pow(x, n + 1));
      return {
        f: div(ln(x), pow(x, n)),
        answer,
        wrong: [
          { expr: div(add(1, mul(n, ln(x))), pow(x, n + 1)), mistake: 'The numerator is $u\'v - uv\'$, so the second term is subtracted.' },
          { expr: div(sub(mul(n, ln(x)), 1), pow(x, n + 1)), mistake: 'The numerator of the quotient rule is $u\'v - uv\'$, with the terms in this order.' },
          { expr: div(sub(1, ln(x)), pow(x, n + 1)), mistake: `The derivative of $x^{${n}}$ is $${n}x^{${n - 1}}$: the factor $${n}$ is missing.` },
          { expr: div(sub(1, mul(n, ln(x))), pow(x, 2 * n)), mistake: `The denominator is $v^{2} = x^{${2 * n}}$, but the common factor $x^{${n - 1}}$ cancels with the numerator, leaving $x^{${n + 1}}$.` },
          { expr: div(1, mul(n, pow(x, n))), mistake: 'A quotient cannot be differentiated by dividing the derivatives. Use $\\frac{u\'v - uv\'}{v^{2}}$.' },
        ],
        steps: [
          `Quotient rule with $u = \\ln(x)$ and $v = x^{${n}}$: $u' = \\frac{1}{x}$, $v' = ${tex(mul(n, pow(x, n - 1)))}$.`,
          '$\\frac{d}{dx}\\frac{u}{v} = \\frac{u\'v - uv\'}{v^{2}}$',
          `$= \\frac{x^{${n - 1}} - ${tex(mul(n, pow(x, n - 1)))}\\ln(x)}{x^{${2 * n}}}$`,
          `Cancel the common factor $x^{${n - 1}}$: $${tex(answer)}$`,
        ],
      };
    },
  },
];
