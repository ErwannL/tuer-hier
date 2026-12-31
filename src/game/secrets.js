// Secrets : pose à chaque départ de course, ramassage, compte. Rangés dans save.seen, comme les enregistreurs : une ancienne sauvegarde reste bonne.
import { SECRETS } from '../level/secrets.js';
import { storeSave } from './save.js';
export const trouves = save => SECRETS.reduce((n, s) => n + (save.seen?.includes(s.id) ? 1 : 0), 0);

export function createGameSecrets(ctx, game) {
  const { events: ev, player, ui } = ctx, S = game.state, solo = () => S.mode && S.mode !== 'multi' && S.mode !== 'epreuve';
  return {
    total: SECRETS.length, get trouves() { return trouves(game.save); },
    poser() { ctx.level.secrets?.poser(solo() ? S.era : '', game.save.seen); },
    update() {
      const L = ctx.level.secrets?.liste; if (!L || !solo()) return; const p = player.pos;
      for (const s of L) { if (!s.la) continue; const dx = s.pos[0] - p.x, dz = s.pos[2] - p.z, dy = s.pos[1] - p.y; if (dx * dx + dz * dz < 2.2 && dy > -.7 && dy < 2) prendre(s); }
    },
  };
  function prendre(s) {
    ctx.level.secrets.prendre(s.id); if (!game.save.seen.includes(s.id)) game.save.seen.push(s.id); storeSave(game.save); const n = trouves(game.save), total = SECRETS.length;
    ui.hud.toast(`Secret ${n} sur ${total} : ${s.titre}`, 4200); ui.hud.subtitle(null, s.texte, 5600); ev.emit('secret', { id: s.id, n, total });
  }
}
