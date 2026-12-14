// index.js: gathers every question template into one list.
//
// A template describes a family of questions. It looks like this:
//
//   {
//     id: 'd-chain-tan-linear',      unique name
//     kind: 'derivative',            or 'integral'
//     level: 'medium',               'easy', 'medium' or 'hard'
//     topic: 'd-chain',              one of TOPICS in generator.js
//     domain: [0.05, 0.2],           optional: x values where everything is defined
//     build(r) {                     r gives random numbers: r.int(2, 6), r.pick([...])
//       return {
//         f:      the function to differentiate or integrate
//         answer: the correct result (for integrals, without the + C)
//         wrong:  [{ expr, mistake }, ...]   at least three realistic wrong results,
//                                            each with a sentence naming the mistake
//         steps:  ['text with $maths$ in it', ...]   the worked solution
//       };
//     },
//   }
//
// Expressions are built with the helpers in expr.js, so each one can be both
// displayed and checked numerically. To add a question, add a template to the
// right file below and run "npm test".

import derivativesEasy from './derivatives-easy.js';
import derivativesMedium from './derivatives-medium.js';
import derivativesHard from './derivatives-hard.js';
import integralsEasy from './integrals-easy.js';
import integralsMedium from './integrals-medium.js';
import integralsHard from './integrals-hard.js';

export const ALL_TEMPLATES = [
  ...derivativesEasy,
  ...derivativesMedium,
  ...derivativesHard,
  ...integralsEasy,
  ...integralsMedium,
  ...integralsHard,
];
