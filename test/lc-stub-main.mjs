// Stand-in for apps/luc-can/js/main.js (the real one touches the DOM): only the shared state object `S`.
import { DEFAULTS, SPEED } from '../apps/luc-can/js/config.js';
export const S = { ...DEFAULTS, running: false, started: false, done: false, t: 0, lanes: [], pins: [], topPad: 0, rate: SPEED, dirty: true };
