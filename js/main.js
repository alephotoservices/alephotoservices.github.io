import { initIndex } from './index.js';
import { initLights } from './lights.js';
import { playOpening } from './opening.js';
import { initTable } from './table.js';

initLights(document.querySelector('#lights'));
initIndex(document.querySelector('.index'), document.querySelectorAll('.room'));
if (!location.hash && !scrollY) playOpening(document.querySelectorAll('.stack'));
initTable(document.querySelector('#table'));
