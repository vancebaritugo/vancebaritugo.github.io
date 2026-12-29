/**
 * The only script every page loads. Everything it wires up is an enhancement:
 * with JavaScript off, every page still reads top to bottom, the case-study
 * tabs and diagram toggles still work (they're radio inputs), and the palette
 * is simply unavailable.
 */
import { initPrefs } from './prefs';
import { initPointer } from './pointer';
import { initCopy } from './copy';
import { initPalette } from './palette';
import { initAchievements } from './achievements';

initPrefs();
initPointer();
initCopy();
initPalette();
initAchievements();
