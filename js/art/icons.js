// PRD 4.5 — ten 16x16 icons, drawn as pixel grids in the PRD palette.
// Codes: k bg, p panel, b border, t text, m muted, a amber, r red, '.' transparent.
import { Pix } from './pixel.js';

const G = {
  strength: [
    '................', '................', '................',
    '.tmm........tmm.', '.tmm........tmm.', '.tmmtt....tttmm.',
    '.tmmmm....mmtmm.', '.tmmmmttttmmtmm.', '.tmmmmmmmmmmtmm.',
    '.tmmmm....mmtmm.', '.tmmmm....mmtmm.', '.tmm........tmm.',
    '.tmm........tmm.', '................', '................', '................'],
  run: [
    '................', '................', '................', '................',
    '....mmmm........', '....mttm........', '...mtttmm.......', '...mttatmm......',
    '...mttattmm.....', '..mtttatttmmm...', '..mttttttttttmm.', '..mtttttttttttm.',
    '..aaaaaaaaaaaaa.', '...m.m.m.m.m.m..', '................', '................'],
  rest: [
    '................', '................', '.....t..t.......', '......t..t......',
    '.....t..t.......', '................', '..mmmmmmmmmm....', '..maaaaaaaam....',
    '..mttttttttmmm..', '..mttttttttm.m..', '..mttttttttm.m..', '..mttttttttmmm..',
    '...mttttttm.....', '..mmmmmmmmmmm...', '................', '................'],
  streak: [
    '................', '................', '...aaa..........', '..aaaaaaaaaaaa..',
    '..aaaaaaaaaaaa..', '..mmmmmmmmmmmm..', '...ttttttttttt..', '.aaaaaaaaaaaa...',
    '.aaaaaaarrraa...', '.mmmmmmmmmmmm...', '..ttttttttttt...', '..aaaaaaaaaaaaa.',
    '..aaaaaaaaaaaaa.', '..mmmmmmmmmmmmm.', '................', '................'],
  food: [
    '................', '................', '........mmmm....', '.......maaaam...',
    '......maaaaaam..', '......maaaaaaam.', '......maaataaam.', '.......maaaaaam.',
    '......mmaaaaam..', '.....tm.mmmmm...', '....tm..........', '..tttm..........',
    '.ttmm...........', '..tm............', '................', '................'],
  recipes: [
    '................', '...t..t..t..t...', '..mtmmtmmtmmtm..', '..mppppppppppm..',
    '..mppppaappppm..', '..mpppaaaapppm..', '..mppppaappppm..', '..mppppppppppm..',
    '..mpttttttttpm..', '..mppppppppppm..', '..mpttttttttpm..', '..mppppppppppm..',
    '..mpttttttppppm.'.slice(0, 16), '..mmmmmmmmmmmm..', '................', '................'],
  physical: [
    '................', '................', '................', '..mmmmmmmmmmmm..',
    '.mttttttttttttm.', '.mtpppppppppptm.', '.mtppaaaaaapptm.', '.mtpppppppppptm.',
    '.mttttttttttttm.', '.mttttttttttttm.', '.mttttttttttttm.', '.mttttttttttttm.',
    '.mttttttttttttm.', '..mmmmmmmmmmmm..', '..m..........m..', '................'],
  settings: [
    '................', '......a..a......', '..aaaaaaaaaaaa..', '..atttttttttta..',
    '..attttaatttta..', '..attaaaaaatta..', '..atttaaaattta..', '..attaattaatta..',
    '..atttttttttta..', '...atttttttta...', '....atttttta....', '.....atttta.....',
    '......aaaa......', '.......aa.......', '................', '................'],
  countdown: [
    '................', '....a....a......', '..rrarrrrarrrr..', '..rrrrrrrrrrrr..',
    '..mttttttttttm..', '..mtmtmtmtmttm..', '..mttttttttttm..', '..mtmtmtmtmttm..',
    '..mttttttttttm..', '..mtmtmtaattm...'.padEnd(16, '.'), '..mttttttaattm..', '..mttttttttttm..',
    '..mmmmmmmmmmmm..', '................', '................', '................'],
};


// Extra 16x16 recipe icons (recipe cards).
const R = {
  egg: [
    '................', '................', '......tttt......', '.....tttttm.....', '....tttttttm....', '....ttttttttm...',
    '...tttaaaatttm..', '...ttaaaaaattm..', '...ttaaaaaattm..', '...tttaaaatttm..', '...ttttttttttm..', '....ttttttttm...',
    '.....ttttttm....', '......mmmm......', '................', '................'],
  burger: [
    '................', '................', '................', '....aaaaaaaa....', '...aatataataa...', '..aaaaaaaaaaaa..',
    '..aaaaaaaaaaaa..', '..rrrrrrrrrrrr..', '..tatatatatata..', '..pppppppppppp..', '..pbpbpbpbpbpp..', '..pppppppppppp..',
    '..aaaaaaaaaaaa..', '...aaaaaaaaaa...', '................', '................'],
  pizza: [
    '................', '................', '..aaaaaaaaaaaa..', '..attttttttttta.', '...tttrttttrt...', '...ttttttttttt...'.slice(0, 16),
    '....ttrtttttt...', '....tttttrtt....', '.....trttttt....', '.....ttttrt.....', '......tttt......', '......trtt......',
    '.......tt.......', '.......t........', '................', '................'],
  bowl: [
    '................', '................', '................', '.....tttttt.....', '...tttttttttt...', '..taattaatttat..',
    '.mmmmmmmmmmmmmm.', '.mttttttttttttm.', '..mttttttttttm..', '..mttttttttttm..', '...mttttttttm...', '....mmmmmmmm....',
    '.....mmmmmm.....', '................', '................', '................'],
  sandwich: [
    '................', '................', '................', '.......aaaa.....', '.....aattttaa...', '...aatttttttta..',
    '..aattttttttta..', '..rrrrrrrrrrrr..', '..tttttttttttt..', '..aaaaaaaaaaaa..', '..attttttttttta.'.slice(0, 16), '..aaaaaaaaaaaa..',
    '................', '................', '................', '................'],
};
Object.assign(G, R);

function magnifier() {
  const p = new Pix(16, 16);
  p.ellipse(6, 6, 5, 5, 'm'); p.ellipse(6, 6, 4, 4, 't'); p.ellipse(6, 6, 3, 3, 'p');
  p.set(4, 4, 't').set(5, 4, 't').set(4, 5, 't').set(3, 6, 'b');
  for (let i = 0; i < 4; i++) { p.set(10 + i, 10 + i, 'a'); p.set(11 + i, 10 + i, 'a'); p.set(10 + i, 11 + i, 'm'); }
  p.set(14, 14, 'a');
  return p;
}

export const ICON_NAMES = ['strength', 'run', 'rest', 'streak', 'food', 'recipes', 'physical', 'review', 'settings', 'countdown'];

const cache = {};
export function icon(name) {
  if (cache[name]) return cache[name];
  let p;
  if (name === 'review') p = magnifier();
  else { p = new Pix(16, 16); p.grid(0, 0, G[name]); }
  cache[name] = p.outline('k');
  return cache[name];
}
export const ICON_GRIDS = G;
