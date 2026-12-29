// Objets du décor bâti (src/level/objets-ph.js). Entrée : [modèle, morceaux, case x, case y, largeur, hauteur, triangles, feuilles, matières écartées].
export default {
  objets: { L: 4, H: 4, px: 1024, m: {
    baril: ['barrel_03', '', 0, 0, 1, 1, 1000], bidon: ['Barrel_02', '', 1, 0, 1, 1, 1100], coffremil: ['wooden_military_crate', '', 1, 1, 1, 1, 2600],
    munitions1: ['old_military_crate', '_a', 2, 1, 1, 1, 1500], munitions2: ['old_military_crate', '_b', 2, 1, 1, 1, 2600], separateur1: ['concrete_road_barrier', '', 3, 1, 1, 1, 1200], groupe: ['portable_generator', '', 1, 2, 1, 1, 6500, 0, 'glass'],
    carton: ['cardboard_box_01', '', 2, 2, .5, .5, 400], pneu: ['old_tyre', '', 2.5, 2, .5, .5, 900], jerrican: ['metal_jerrycan_green', '', 2, 2.5, .5, .5, 1500], boitemun: ['ammo_box', '', 2.5, 2.5, .5, .5, 900], outils: ['metal_tool_chest', '', 3.5, 2, .5, .5, 2400], sac: ['trashbag', '', 3, 2.5, .5, .5, 800], torche: ['portable_searchlight', '', 3.5, 2.5, .5, .5, 2200, 0, 'glass'],
    armoire1: ['utility_box_01', '', 1, 3, 1, 1, 1800], armoire2: ['utility_box_02', '', 2, 3, 1, 1, 2200],
    chaiseplast: ['plastic_monobloc_chair_01', '', 3.5, 3, .5, .5, 1500], } },
  rue: { L: 4, H: 3, px: 1024, m: {
    bachee: ['covered_car', '', 0, 0, 1, 1, 3000], bac1: ['planter_box_01', '', 1, 0, 1, 1, 1500], bac2: ['planter_box_02', '', 2, 0, 1, 1, 1700],
    clim1: ['exterior_aircon_unit', 'aircon_unit', 0, 1, 1, .5, 2300], clim2: ['exterior_aircon_unit', 'rusted', 0, 1.5, 1, .5, 2300], poubelle1: ['metal_trash_can', 'can(_lid|_handle_left|_handle_right)?', 1, 1, 1, 1, 1500], poubelle2: ['metal_trash_can', 'rust(_lid|_handle_left|_handle_right)?', 2, 1, 1, 1, 1500],
    cageot: ['plastic_crate_03', '', 3.5, 1, .5, .5, 2000], borne2: ['fire_hydrant', 'aged', 3.5, 1.5, .5, .5, 1300],
    ardoise: ['standing_chalkboard_01', '', 0, 2, 1, .5, 900], tonneau1: ['wooden_barrels_01', 'barrel01', 2, 2, 1, 1, 4600] } },
  pots: { L: 1, H: 1, px: 1024, decoupe: true, m: { pot2: ['potted_plant_02', '', 0, 0, 1, 1, 3600] } },
};
