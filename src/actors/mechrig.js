// Pivots des machines (repère du modèle, avant = -z).
/** Drone : 0 coque, 1 à 4 rotors, 5 canon, 6 à 9 bras et carénages, 10 œil. */
export const DRONE = [[0, 0, 0], [.30, .02, -.24], [-.30, .02, -.24], [.30, .02, .27], [-.30, .02, .27], [0, -.105, -.10], [.30, .02, -.24], [-.30, .02, -.24], [.30, .02, .27], [-.30, .02, .27], [0, .012, -.262]];
/** Tourelle : 0 trépied, 1 fourche, 2 culasse, 3 et 4 canons (recul), 5 radar tournant, 6 caisse de munitions, 7 bouclier. */
export const TURRET = [[0, 0, 0], [0, .74, 0], [0, 1.02, 0], [.050, 1.0, -.29], [-.050, 1.0, -.29], [0, 1.135, .06], [-.215, .90, .03], [0, 1.02, -.20]];
