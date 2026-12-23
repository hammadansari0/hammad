// Thinks on its own thread so the page stays responsive. ai.js and the rules are
// copied next to this file by the build (see vite.config.js).
import { chooseMove } from './ai.js';

self.onmessage = ({ data }) => {
  self.postMessage({ id: data.id, move: chooseMove(data.game, data.match, data.level) });
};
