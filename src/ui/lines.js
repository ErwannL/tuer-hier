// Lecture de dialogues : la scène 3D reste visible, une ligne à la fois en bas de l'image. Le joueur passe à la suite ; `auto` : les lignes défilent seules.
import { h } from './dom.js';
const V = t => t === 'Cible Zéro' ? ' cible' : '';
/** Joue des lignes dans `host` ; promesse résolue à la fin. ctl reçoit next() et skip(). */
export function playLines(host, lines, ctl, { auto = false } = {}) {
  return new Promise(done => {
    let i = -1, timer = 0, over = false;
    const who = h('p.qui'), text = h('p.dit'), bar = h('div.avance', ...lines.map(() => h('i'))); host.replaceChildren(who, text, bar);
    const end = () => { if (over) return; over = true; clearTimeout(timer); done(); };
    ctl.next = () => {
      clearTimeout(timer); if (over) return; if (++i >= lines.length) return end();
      const l = lines[i]; who.textContent = l.who || ''; who.className = 'qui' + V(l.who); text.className = 'dit' + (l.who ? '' : ' recit');
      text.replaceChildren(h('span', l.text)); for (let k = 0; k < lines.length; k++) bar.children[k].className = k <= i ? 'lu' : '';
      if (auto) timer = setTimeout(ctl.next, 1500 + l.text.length * 58);
    };
    ctl.skip = end; ctl.next();
  });
}
