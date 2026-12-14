// expr.js: a small toolkit for building mathematical expressions.
//
// An expression is built once, from small pieces:
//     mul(2, pow(sec(mul(2, x)), 2))          means  2 sec²(2x)
// and can then be used in two ways:
//     tex(expression)           -> the LaTeX to show:   2\sec^{2}(2x)
//     evaluate(expression, 0.3) -> its value at x = 0.3: a number
// Because the picture and the number come from the same object, the tests that check the
// numbers are checking exactly what appears on screen.
//
// The builders tidy up as they go (1·x becomes x, x·x² becomes x³, 0 terms vanish),
// so question templates can be written naturally without producing ugly output.

// ---------- numbers: exact fractions, never decimals ----------

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** The fraction p/q in lowest terms, e.g. frac(2, 6) is one third. */
export function frac(p, q = 1) {
  if (!Number.isInteger(p) || !Number.isInteger(q) || q === 0) {
    throw new Error(`frac(${p}, ${q}): whole numbers only, and the bottom must not be 0`);
  }
  const sign = q < 0 ? -1 : 1;
  const g = gcd(p, q) || 1;
  return { type: 'num', n: (sign * p) / g, d: (sign * q) / g };
}

export const num = (n) => frac(n, 1);

/** Accept plain JavaScript whole numbers wherever an expression is expected. */
function toExpr(value) {
  if (typeof value === 'number') return num(value);
  if (value && typeof value === 'object' && value.type) return value;
  throw new Error(`Not an expression: ${value}`);
}

const isNum = (e) => e.type === 'num';
const isOne = (e) => isNum(e) && e.n === 1 && e.d === 1;
const isZero = (e) => isNum(e) && e.n === 0;
const times = (a, b) => frac(a.n * b.n, a.d * b.d);
const plus = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const ONE = num(1);

// ---------- the variable ----------

export const x = Object.freeze({ type: 'var' });

// ---------- builders ----------

/** A sum. add(a, b, c) is a + b + c. Terms stay in the order given, so add(1, neg(x)) is 1 − x. */
export function add(...terms) {
  const flat = [];
  for (const term of terms.map(toExpr)) {
    if (term.type === 'add') flat.push(...term.terms);
    else flat.push(term);
  }
  // Gather plain numbers into one, kept where the first of them stood.
  const kept = [];
  let constantAt = -1;
  for (const term of flat) {
    if (!isNum(term)) kept.push(term);
    else if (constantAt === -1) { constantAt = kept.length; kept.push(term); }
    else kept[constantAt] = plus(kept[constantAt], term);
  }
  const terms2 = kept.filter((term) => !isZero(term));
  if (terms2.length === 0) return num(0);
  if (terms2.length === 1) return terms2[0];
  return { type: 'add', terms: terms2 };
}

/** a − b */
export const sub = (a, b) => add(a, neg(b));

/** −a */
export const neg = (a) => mul(-1, a);

/** Split an expression into its numeric coefficient and everything else: 3x² -> [3, [x²]]. */
function coefficientAndFactors(e) {
  if (isNum(e)) return [e, []];
  if (e.type === 'mul') return [e.coef, e.factors];
  return [ONE, [e]];
}

/** A product. mul(3, x, sin(x)) is 3x sin(x). Fractions inside are merged into one fraction. */
export function mul(...parts) {
  let coef = ONE;
  const factors = [];        // things on the top
  const below = [];          // things on the bottom, from any div() among the parts

  for (const part of parts.map(toExpr)) {
    if (part.type === 'div') {
      const [topCoef, topFactors] = coefficientAndFactors(part.num);
      const [bottomCoef, bottomFactors] = coefficientAndFactors(part.den);
      coef = times(coef, frac(topCoef.n * bottomCoef.d, topCoef.d * bottomCoef.n));
      factors.push(...topFactors);
      below.push(...bottomFactors);
    } else {
      const [partCoef, partFactors] = coefficientAndFactors(part);
      coef = times(coef, partCoef);
      factors.push(...partFactors);
    }
  }
  if (coef.n === 0) return num(0);

  if (below.length) {
    // Whole-number part of the coefficient goes on top, its denominator underneath.
    return makeDiv(product(num(coef.n), factors), product(num(coef.d), below));
  }
  return product(coef, factors);
}

/** Build a product node from a coefficient and factors, merging powers of x. */
function product(coef, factors) {
  let xPower = num(0);
  let sawX = false;
  const others = [];
  for (const factor of factors) {
    if (factor.type === 'var') {
      xPower = plus(xPower, ONE);
      sawX = true;
    } else if (factor.type === 'pow' && factor.base.type === 'var' && isNum(factor.exp)) {
      xPower = plus(xPower, factor.exp);
      sawX = true;
    } else {
      others.push(factor);
    }
  }
  const merged = sawX && !isZero(xPower) ? [pow(x, xPower), ...others] : others;

  if (merged.length === 0) return coef;
  if (isOne(coef) && merged.length === 1) return merged[0];
  // −(a + b) is stored as −a − b, so a minus sign in front of a sum is never lost.
  if (coef.n === -1 && coef.d === 1 && merged.length === 1 && merged[0].type === 'add') {
    return add(...merged[0].terms.map((term) => mul(-1, term)));
  }
  return { type: 'mul', coef, factors: merged };
}

/** A fraction with expressions on top and bottom: div(x, add(x, 1)) is x / (x + 1). */
export function div(top, bottom) {
  const b = toExpr(bottom);
  // Dividing by a fraction is multiplying by it upside down.
  if (b.type === 'div') return mul(top, b.den, div(1, b.num));
  return mul(toExpr(top), { type: 'div', num: ONE, den: b });
}

function makeDiv(top, bottom) {
  if (isNum(bottom)) {
    // Nothing but a number underneath: it is just a fractional coefficient.
    const [coef, factors] = coefficientAndFactors(top);
    return product(times(coef, frac(bottom.d, bottom.n)), factors);
  }
  return { type: 'div', num: top, den: bottom };
}

/** A power. pow(x, 3) is x³, pow(x, frac(1, 2)) is √x, pow(sin(x), 2) is sin²(x). */
export function pow(base, exponent) {
  const b = toExpr(base);
  const e = toExpr(exponent);
  if (isNum(e)) {
    if (isZero(e)) return ONE;
    if (isOne(e)) return b;
    // A plain number to a whole positive power is just worked out: pow(2, 3) is 8.
    if (isNum(b) && e.d === 1 && e.n > 0) return frac(b.n ** e.n, b.d ** e.n);
    // (x^a)^b = x^(ab)
    if (b.type === 'pow' && b.base.type === 'var' && isNum(b.exp)) return pow(x, times(b.exp, e));
  }
  return { type: 'pow', base: b, exp: e };
}

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sec: (v) => 1 / Math.cos(v),
  csc: (v) => 1 / Math.sin(v),
  cot: (v) => 1 / Math.tan(v),
  exp: Math.exp,
  ln: Math.log,
  lnabs: (v) => Math.log(Math.abs(v)),   // ln|x|
  arcsin: Math.asin,
  arctan: Math.atan,
  sqrt: Math.sqrt,
};

function fn(name, argument) {
  return { type: 'fn', name, arg: toExpr(argument) };
}

export const sin = (a) => fn('sin', a);
export const cos = (a) => fn('cos', a);
export const tan = (a) => fn('tan', a);
export const sec = (a) => fn('sec', a);
export const csc = (a) => fn('csc', a);
export const cot = (a) => fn('cot', a);
/** e to the power a */
export const exp = (a) => fn('exp', a);
export const ln = (a) => fn('ln', a);
/** ln|a|, the form used in integrals of 1/x */
export const lnabs = (a) => fn('lnabs', a);
export const arcsin = (a) => fn('arcsin', a);
export const arctan = (a) => fn('arctan', a);
export const sqrt = (a) => fn('sqrt', a);

// ---------- value at a point ----------

/** The value of an expression at x = at. May be NaN or infinite where it is undefined. */
export function evaluate(e, at) {
  switch (e.type) {
    case 'num': return e.n / e.d;
    case 'var': return at;
    case 'add': return e.terms.reduce((sum, term) => sum + evaluate(term, at), 0);
    case 'mul': return e.factors.reduce((p, factor) => p * evaluate(factor, at), e.coef.n / e.coef.d);
    case 'div': return evaluate(e.num, at) / evaluate(e.den, at);
    case 'pow': return evaluate(e.base, at) ** evaluate(e.exp, at);
    case 'fn': return FUNCTIONS[e.name](evaluate(e.arg, at));
    default: throw new Error(`Unknown expression type: ${e.type}`);
  }
}

// ---------- LaTeX ----------

/** Does the expression start with a minus sign when written out? */
function isNegative(e) {
  if (isNum(e)) return e.n < 0;
  if (e.type === 'mul') return e.coef.n < 0;
  if (e.type === 'div') return isNegative(e.num);
  return false;
}

/** Brackets round some LaTeX; taller ones if it contains a fraction. */
const bracket = (s) => (s.includes('\\frac') ? `\\left(${s}\\right)` : `(${s})`);

function numTex(e) {
  const sign = e.n < 0 ? '-' : '';
  const top = Math.abs(e.n);
  return e.d === 1 ? `${sign}${top}` : `${sign}\\frac{${top}}{${e.d}}`;
}

// Order of the factors in a product: powers of x, then brackets, then e^..., then the rest.
// This gives the usual way of writing things: 2x e^{x} sin(x), not sin(x) e^{x} x 2.
function rank(factor) {
  if (factor.type === 'var' || (factor.type === 'pow' && factor.base.type === 'var')) return 0;
  if (factor.type === 'add' || (factor.type === 'pow' && factor.base.type === 'add')) return 1;
  if (factor.type === 'fn' && (factor.name === 'exp' || factor.name === 'sqrt')) return 2;
  return 3;
}

function factorsTex(factors) {
  return [...factors]
    .sort((a, b) => rank(a) - rank(b))   // sort() keeps the given order for equal ranks
    .map((factor) => (factor.type === 'add' ? bracket(tex(factor)) : tex(factor)))
    .join('');
}

function mulTex(e) {
  const sign = e.coef.n < 0 ? '-' : '';
  const size = frac(Math.abs(e.coef.n), e.coef.d);
  const rest = factorsTex(e.factors);
  if (isOne(size)) return `${sign}${rest}`;
  // A fraction times a power of x is written as one fraction: x³/3 rather than (1/3)x³.
  if (size.d !== 1 && e.factors.length === 1 && rank(e.factors[0]) === 0) {
    return `${sign}\\frac{${size.n === 1 ? '' : size.n}${rest}}{${size.d}}`;
  }
  // Likewise a fraction times a sum: (x + 2)/2 rather than (1/2)(x + 2).
  if (size.d !== 1 && e.factors.length === 1 && e.factors[0].type === 'add') {
    const top = size.n === 1 ? tex(e.factors[0]) : `${size.n}${rest}`;
    return `${sign}\\frac{${top}}{${size.d}}`;
  }
  // "3 · 2^x" needs a dot; "3x" does not.
  const joiner = /^\d/.test(rest) ? ' \\cdot ' : '';
  return `${sign}${numTex(size)}${joiner}${rest}`;
}

const TRIG = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'];

function powTex(e) {
  const { base, exp: exponent } = e;
  if (isNum(exponent) && exponent.n === 1 && exponent.d === 2) return `\\sqrt{${tex(base)}}`;

  const power = `^{${tex(exponent)}}`;
  // sin²(x) is written with the power on the function name.
  if (base.type === 'fn' && TRIG.includes(base.name) && isNum(exponent) && exponent.d === 1 && exponent.n > 1) {
    return `\\${base.name}${power}${bracket(tex(base.arg))}`;
  }
  const simple = base.type === 'var' || (isNum(base) && base.d === 1 && base.n >= 0);
  return `${simple ? tex(base) : bracket(tex(base))}${power}`;
}

function fnTex(e) {
  const inside = tex(e.arg);
  switch (e.name) {
    case 'exp': return `e^{${inside}}`;
    case 'sqrt': return `\\sqrt{${inside}}`;
    case 'lnabs': return `\\ln\\left|${inside}\\right|`;
    default: return `\\${e.name}${bracket(inside)}`;
  }
}

/** The LaTeX for an expression. */
export function tex(expression) {
  const e = toExpr(expression);
  switch (e.type) {
    case 'num': return numTex(e);
    case 'var': return 'x';
    case 'add':
      return e.terms.map((term, i) => {
        if (i === 0) return tex(term);
        if (!isNegative(term)) return ` + ${tex(term)}`;
        const positive = neg(term);
        return ` - ${positive.type === 'add' ? bracket(tex(positive)) : tex(positive)}`;
      }).join('');
    case 'mul': return mulTex(e);
    case 'div':
      // Write −(a/b) rather than (−a)/b.
      return isNegative(e.num)
        ? `-\\frac{${tex(neg(e.num))}}{${tex(e.den)}}`
        : `\\frac{${tex(e.num)}}{${tex(e.den)}}`;
    case 'pow': return powTex(e);
    case 'fn': return fnTex(e);
    default: throw new Error(`Unknown expression type: ${e.type}`);
  }
}
