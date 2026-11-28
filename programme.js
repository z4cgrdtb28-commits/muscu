// LE PROGRAMME : toutes les données sont ici, et seulement ici.
// Pour changer un exercice, c'est ce fichier qu'on modifie.

// Temps de repos en secondes, selon la fourchette de reps.
export const REPOS = {
  '6-8': 150,
  '6-10': 150,
  '8-10': 120,
  '8-12': 90,
  '10-12': 90,
  '12-15': 60,
};

// De combien de kg on augmente, selon le matériel.
// Haltères : poids d'UN haltère. Poids du corps : le lest ajouté.
export const PALIERS = {
  barre: 2.5,
  halteres: 2,
  machine: 2.5,
  poulie: 2.5,
  corps: 2.5,
};

// Petits raccourcis pour écrire les exercices de façon lisible.
// "jour" suit la règle de JavaScript : 1 = lundi, 2 = mardi, etc.
// options.poidsDepart : poids proposé la toute première fois (0 sinon).
const exo = (nom, series, reps, materiel, muscles, remplacements, options = {}) =>
  ({ nom, series, reps, materiel, muscles, remplacements, ...options });

// assistance : true = les kg notés sont une AIDE (plus de kg = plus facile).
const alt = (nom, materiel, options = {}) => ({ nom, materiel, ...options });

export const PROGRAMME = [
  {
    id: 'PA',
    nom: 'Pousser A',
    nomCourt: 'Pous. A',
    jour: 1,
    jourCourt: 'Lun',
    jourLong: 'Lundi',
    muscles: 'Pecs · Épaules · Triceps',
    dureeIndicative: 75,
    couleur: '#7AA2F7',
    teinte: '#18223A',
    exercices: [
      exo('Développé couché barre', 3, '6-8', 'barre', ['pecs', 'triceps'], [
        alt('Développé couché haltères', 'halteres'),
        alt('Développé couché machine', 'machine'),
      ], { poidsDepart: 20, texteObjectif: 'au développé couché' }),
      exo('Développé incliné haltères', 3, '8-10', 'halteres', ['pecs', 'epaules'], [
        alt('Développé incliné barre', 'barre'),
        alt('Développé incliné machine', 'machine'),
      ]),
      exo('Développé militaire haltères assis', 3, '8-10', 'halteres', ['epaules', 'triceps'], [
        alt('Développé épaules machine', 'machine'),
        alt('Développé militaire barre', 'barre'),
      ]),
      exo('Élévations latérales haltères', 4, '12-15', 'halteres', ['epaules'], [
        alt('Élévations latérales poulie', 'poulie'),
        alt('Élévations latérales machine', 'machine'),
      ]),
      exo('Extension triceps corde', 3, '10-12', 'poulie', ['triceps'], [
        alt('Extension barre droite à la poulie', 'poulie'),
        alt('Barre au front EZ', 'barre'),
      ]),
    ],
  },
  {
    id: 'TA',
    nom: 'Tirer A',
    nomCourt: 'Tirer A',
    jour: 2,
    jourCourt: 'Mar',
    jourLong: 'Mardi',
    muscles: 'Dos · Trapèzes · Biceps',
    dureeIndicative: 70,
    couleur: '#5CCFC0',
    teinte: '#12302C',
    exercices: [
      exo('Tractions', 3, '6-10', 'corps', ['dos', 'biceps'], [
        alt('Tirage vertical prise large', 'poulie'),
        alt('Tractions assistées machine', 'machine', { assistance: true }),
      ], { texteObjectif: 'aux tractions' }),
      exo('Rowing machine poitrine appuyée', 3, '8-10', 'machine', ['dos'], [
        alt('Rowing haltère un bras', 'halteres'),
        alt('Rowing poulie basse', 'poulie'),
      ]),
      exo('Tirage horizontal prise serrée', 3, '10-12', 'poulie', ['dos'], [
        alt('Rowing machine', 'machine'),
        alt('Rowing haltère un bras', 'halteres'),
      ]),
      exo('Face pull', 3, '12-15', 'poulie', ['epaules', 'trapezes'], [
        alt('Oiseau machine', 'machine'),
        alt('Oiseau haltères', 'halteres'),
      ]),
      exo('Haussements d’épaules haltères', 3, '10-12', 'halteres', ['trapezes'], [
        alt('Haussements barre', 'barre'),
        alt('Haussements machine', 'machine'),
      ]),
      exo('Curl barre EZ', 3, '8-12', 'barre', ['biceps'], [
        alt('Curl haltères', 'halteres'),
        alt('Curl poulie', 'poulie'),
      ]),
    ],
  },
  {
    id: 'PB',
    nom: 'Pousser B',
    nomCourt: 'Pous. B',
    jour: 4,
    jourCourt: 'Jeu',
    jourLong: 'Jeudi',
    muscles: 'Pecs · Épaules · Triceps',
    dureeIndicative: 75,
    couleur: '#A390F0',
    teinte: '#221D3A',
    exercices: [
      exo('Développé incliné machine', 3, '8-10', 'machine', ['pecs'], [
        alt('Développé incliné haltères', 'halteres'),
        alt('Développé incliné barre', 'barre'),
      ], { texteObjectif: 'au développé incliné' }),
      exo('Développé épaules machine', 3, '8-10', 'machine', ['epaules'], [
        alt('Développé militaire haltères assis', 'halteres'),
        alt('Arnold press', 'halteres'),
      ]),
      exo('Élévations latérales poulie', 4, '12-15', 'poulie', ['epaules'], [
        alt('Élévations latérales haltères', 'halteres'),
        alt('Élévations latérales machine', 'machine'),
      ]),
      exo('Dips', 3, '8-12', 'corps', ['pecs', 'triceps'], [
        alt('Dips machine', 'machine'),
        alt('Développé couché prise serrée', 'barre'),
      ]),
      exo('Écarté poulie vis-à-vis', 3, '12-15', 'poulie', ['pecs'], [
        alt('Pec deck', 'machine'),
        alt('Écarté haltères', 'halteres'),
      ]),
      exo('Extension triceps au-dessus de la tête', 2, '10-12', 'poulie', ['triceps'], [
        alt('Extension triceps corde', 'poulie'),
        alt('Barre au front EZ', 'barre'),
      ]),
    ],
  },
  {
    id: 'TB',
    nom: 'Tirer B',
    nomCourt: 'Tirer B',
    jour: 5,
    jourCourt: 'Ven',
    jourLong: 'Vendredi',
    muscles: 'Dos · Arrière épaules · Biceps',
    dureeIndicative: 70,
    couleur: '#E28FC4',
    teinte: '#33192B',
    exercices: [
      exo('Tirage vertical prise large', 3, '10-12', 'poulie', ['dos'], [
        alt('Tractions', 'corps'),
        alt('Tirage vertical prise serrée', 'poulie'),
      ], { texteObjectif: 'au tirage vertical' }),
      exo('Rowing haltère un bras', 3, '8-10', 'halteres', ['dos'], [
        alt('Rowing machine', 'machine'),
        alt('Rowing poulie basse', 'poulie'),
      ]),
      exo('Pull-over poulie', 3, '12-15', 'poulie', ['dos'], [
        alt('Pull-over haltère', 'halteres'),
        alt('Tirage bras tendus', 'poulie'),
      ]),
      exo('Oiseau machine', 3, '12-15', 'machine', ['epaules'], [
        alt('Face pull', 'poulie'),
        alt('Oiseau haltères', 'halteres'),
      ]),
      exo('Curl incliné haltères', 3, '10-12', 'halteres', ['biceps'], [
        alt('Curl pupitre', 'barre'),
        alt('Curl haltères debout', 'halteres'),
      ]),
      exo('Curl marteau', 2, '10-12', 'halteres', ['biceps'], [
        alt('Curl corde à la poulie', 'poulie'),
        alt('Curl marteau poulie', 'poulie'),
      ]),
    ],
  },
];

// Retrouve un exercice (ou un remplacement) par son nom, pour son matériel.
export function trouverExercice(nom) {
  const exercices = PROGRAMME.flatMap((seance) => seance.exercices);
  const trouve = exercices.find((e) => e.nom === nom)
    ?? exercices.flatMap((e) => e.remplacements).find((r) => r.nom === nom);
  // Nom inconnu (ancien historique importé) : on le traite comme une machine.
  return trouve ?? { nom, materiel: 'machine' };
}

// Transforme 150 en "2:30".
export function formaterDuree(secondes) {
  const minutes = Math.floor(secondes / 60);
  const reste = String(secondes % 60).padStart(2, '0');
  return `${minutes}:${reste}`;
}

// La prochaine séance prévue APRÈS ce jour-là, avec le nom du jour.
export function prochaineSeance(date) {
  const jour = date.getDay() === 0 ? 7 : date.getDay();
  const seance = PROGRAMME.find((s) => s.jour > jour) ?? PROGRAMME[0];
  return { seance, quand: seance.jourLong.toLowerCase() };
}

// La séance du jour, ou sinon la prochaine prévue.
export function seanceDuJourOuSuivante(date = new Date()) {
  const jour = date.getDay() === 0 ? 7 : date.getDay(); // dimanche = 7
  return PROGRAMME.find((seance) => seance.jour >= jour) ?? PROGRAMME[0];
}
