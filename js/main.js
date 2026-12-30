import { deal } from './deal.js';
import { initLights } from './lights.js';
import { shuffle } from './shuffle.js';
import { initTable } from './table.js';

initLights(document.querySelector('#lights'));
if (!location.hash && !scrollY) deal(document.querySelectorAll('.stack'));
initTable(document.querySelector('#table'));
shuffle(document.querySelectorAll('.stack'));
