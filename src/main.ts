import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/outfit/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import { env, startScroll, ScrollTrigger, watchLayout, queueRefresh } from './fx/env';
import { initMedia } from './fx/media';
import { hash as mediaHash } from 'virtual:media';
import { initHero } from './fx/hero';
import { runIntro } from './fx/intro';
import { splitHeads, standardReveals, photoReveals, counters, scrubWords } from './fx/reveals';
import { initTheme, initNav, initMenu, initCursor, initButtons, initGlowAndTilt, initDrawer, initLightbox } from './fx/ui';
import { initTrails, initTypewriter, initTabs, initParting, initMap, initDecks, initSpecies, initMarquee, initStack, initDays, initReef, initReel, initLoop, initSupport, initMonths, initIslandClock, initFaq, initFooter, initHandoff, initTiers } from './fx/sections';
import { initForms } from './fx/forms';
import { initScrollbar } from './fx/scrollbar';
import { initDepth } from './fx/depth';
import { initPhotoMarquees } from './fx/marquee';

const root = document.documentElement;
if (env.reduced) root.classList.add('reduced');
if (location.search.includes('chips')) root.classList.add('show-chips');

initTheme();
initMedia();
startScroll();
initScrollbar();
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
// Set-up runs in short slices with a yield between them, so the first scroll and tap are never stuck behind one
// long task. Every trigger is created before the single sort and refresh at the end, so positions are exact.
const breathe = () => new Promise<void>((r) => {
  const s = (globalThis as unknown as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (s?.yield) s.yield().then(r); else setTimeout(r, 0);
});
fontsIn.then(async () => {
  root.classList.add('fonts-in');
  splitHeads();
  standardReveals();
  photoReveals();
  counters();
  scrubWords();
  await breathe();
  initTrails();
  initTypewriter();
  initTabs();
  initParting();
  initMap();
  await breathe();
  initDecks();
  initSpecies();
  initMarquee();
  initPhotoMarquees();
  initStack();
  await breathe();
  initDays();
  initReef();
  initHandoff();
  initTiers();
  await breathe();
  initReel();
  initLoop();
  initSupport();
  initMonths();
  initFaq();
  initFooter();
  initDepth();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  watchLayout();
});
runIntro(() => hero.intro());
window.addEventListener('load', () => {
  queueRefresh(120);
  // photo cache (public/sw.js): top-level page only, over https or on localhost, never in a framed preview
  try {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window && (location.protocol === 'https:' || local)) {
      const base = import.meta.env.BASE_URL;
      navigator.serviceWorker.register(`${base}sw.js?v=${mediaHash}`, { scope: base }).catch(() => undefined);
    }
  } catch { /* storage or workers blocked */ }
});
// fonts that arrive after the 2.5 s cap change line breaks: measure again once they are in
document.fonts?.addEventListener?.('loadingdone', () => queueRefresh());
