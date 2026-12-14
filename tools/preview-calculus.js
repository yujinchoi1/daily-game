// preview-calculus.js: prints sample calculus questions as text, for checking templates by eye.
//
//   node tools/preview-calculus.js                 one question from every template
//   node tools/preview-calculus.js chain           only templates whose id contains "chain"
//   node tools/preview-calculus.js i-parts 3       three questions from each matching template
//
// This is a helper for writing templates. The app itself never runs it.

import { ALL_TEMPLATES } from '../js/calculus/templates/index.js';
import { generate, makeRng } from '../js/calculus/generator.js';

const [filter = '', countText = '1'] = process.argv.slice(2);
const count = Number(countText) || 1;

for (const template of ALL_TEMPLATES.filter((t) => t.id.includes(filter))) {
  for (let n = 1; n <= count; n++) {
    const question = generate(template, makeRng(n * 7919));
    console.log(`\n=== ${template.id}  [${template.kind}, ${template.level}, ${template.topic}]`);
    if (!question) {
      console.log('   (these random numbers left fewer than three usable wrong options)');
      continue;
    }
    console.log(`   ${question.title}:  ${question.promptTex}`);
    for (const option of question.options) {
      console.log(`   ${option.correct ? '[x]' : '[ ]'} ${option.tex}${option.correct ? '' : `\n         -> ${option.mistake}`}`);
    }
    console.log('   Solution:');
    for (const step of question.steps) console.log(`     ${step}`);
  }
}
