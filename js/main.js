// main.js: the starting point. Lists every screen and hands control to the router.

import { startRouter } from './router.js';
import { el, page } from './ui/dom.js';
import { homeScreen } from './home/home.js';
import { backupScreen } from './settings/backup.js';
import { mathsSetupScreen } from './maths/setup.js';
import { mathsGameScreen } from './maths/game.js';
import { mathsStatsScreen } from './maths/stats.js';

// Temporary screen for modes that are not built yet.
function comingSoon(title) {
  return ({ outlet }) => {
    outlet.append(
      page({ title, back: { href: '#/', label: 'Home' } },
        el('p', { class: 'card muted' }, `${title} is not built yet. It arrives in a later step.`),
      ),
    );
  };
}

// Address -> screen. Add a line here to add a screen.
const routes = {
  '/': homeScreen,
  '/backup': backupScreen,
  '/maths': mathsSetupScreen,
  '/maths/play': mathsGameScreen,
  '/maths/stats': mathsStatsScreen,
  '/vocab': comingSoon('Vocabulary'),
  '/calculus': comingSoon('Calculus'),
  '/sudoku': comingSoon('Sudoku'),
};

startRouter(routes, document.getElementById('app'));
