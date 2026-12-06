import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/outfit/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import { env, startScroll, ScrollTrigger, watchLayout, queueRefresh } from './fx/env';
import { initMedia } from './fx/media';
import { initHero } from './fx/hero';
import { runIntro } from './fx/intro';
import { splitHeads, standardReveals, photoReveals, counters, scrubWords } from './fx/reveals';
import { initTheme, initNav, initMenu, initCursor, initButtons, initGlowAndTilt, initDrawer, initLightbox } from './fx/ui';
import { initTrails, initTypewriter, initTabs, initParting, initMap, initHabitats, initSpecies, initMarquee, initStack, initDays, initTimeline, initReef, initBoard, initLoop, initSupport, initMonths, initIslandClock, initFaq, initFooter, initHandoff } from './fx/sections';
import { initForms } from './fx/forms';

const root = document.documentElement;
if (env.reduced) root.classList.add('reduced');
if (location.search.includes('chips')) root.classList.add('show-chips');

initTheme();
initMedia();
startScroll();
const hero = initHero();
initNav();
initMenu();
initCursor();
initButtons();
initGlowAndTilt();
initDrawer();
initLightbox();
initForms();
initIslandClock();

const fontsIn = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
fontsIn.then(() => {
  root.classList.add('fonts-in');
  splitHeads();
  standardReveals();
  photoReveals();
  counters();
  scrubWords();
  initTrails();
  initTypewriter();
  initTabs();
  initParting();
  initMap();
  initHabitats();
  initSpecies();
  initMarquee();
  initStack();
  initDays();
  initTimeline();
  initReef();
  initHandoff();
  initBoard();
  initLoop();
  initSupport();
  initMonths();
  initFaq();
  initFooter();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  watchLayout();
});
runIntro(() => hero.intro());
window.addEventListener('load', () => queueRefresh(120));
// fonts that arrive after the 2.5 s cap change line breaks: measure again once they are in
document.fonts?.addEventListener?.('loadingdone', () => queueRefresh());
