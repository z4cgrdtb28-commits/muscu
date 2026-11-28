// Toutes les icônes sont des dessins au trait (reprises des maquettes).

// Icônes du matériel
export const MATERIELS = {
  barre: { nom: 'Barre', trace: 'M2 12h20M5 7v10M8 9v6M19 7v10M16 9v6' },
  halteres: { nom: 'Haltères', trace: 'M8 12h8M5 8v8M8 9v6M19 8v8M16 9v6' },
  poulie: { nom: 'Poulie', trace: 'M9 5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M12 8v9M12 17l-4 3M12 17l4 3M7 20h10' },
  machine: { nom: 'Machine', trace: 'M4 3h5v18H4zM9 7h11M15 7v7M11 18h9M11 18v-5' },
  corps: { nom: 'Poids du corps', trace: 'M3 4h18M10 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M9 4l3 4l3-4M12 12v6M12 18l-2 3M12 18l2 3' },
};

// Icônes du menu
export const ICONES_MENU = {
  accueil: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  programme: 'M14.4 14.4 9.6 9.6M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z',
  historique: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  progres: 'M3 17l6-6 4 4 8-8M15 7h6v6',
};

// Rond de l'Accueil quand aucun prénom n'est saisi.
export const ICONE_PERSONNE = 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M4 21a8 8 0 0 1 16 0';

// Grands dessins d'exercice (reprise de la maquette Séance).
export const ILLUSTRATIONS = {
  'Développé couché barre': '<svg role="img" aria-label="Illustration : développé couché, allongé sur le banc, barre au-dessus de la poitrine" width="92" height="74" viewBox="0 0 88 70" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 50h60" stroke-width="4"/><path d="M22 50v14M66 50v14"/><path d="M13 44a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/><path d="M23 46h34"/><path d="M57 46l12 4l6 14"/><path d="M34 46l-3-13l3-13"/><path d="M6 20h76"/><path d="M12 12v16M18 14v12M76 12v16M70 14v12" stroke-width="3"/></svg>',
};

// Fabrique le code d'une icône. Elle prend la couleur du texte autour d'elle.
export function icone(trace, taille, epaisseur = 2, description = '') {
  const accessibilite = description
    ? `role="img" aria-label="${description}"`
    : 'aria-hidden="true"';
  return `<svg ${accessibilite} width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round"><path d="${trace}"/></svg>`;
}
