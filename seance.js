// LA SÉANCE : sa création, son contenu, et ce qu'on enregistre à la fin.
import { PROGRAMME } from './programme.js';
import { proposer, proposerLeger, dernierPassage } from './progression.js';
import { dateLocale } from './formats.js';
import { palierPour, estSemaineLegere, REGLAGES_PAR_DEFAUT } from './reglages.js';

// Au-delà de ce délai après la dernière série, on considère que la séance
// s'est arrêtée à cette dernière série (utile après "Reprendre plus tard").
const DELAI_OUBLI = 30 * 60 * 1000;

// Un exercice prêt à faire, avec le poids et les reps proposés.
// "fiche" : le nom et le matériel ; "plan" : le nombre de séries et la fourchette.
export function preparerExercice(fiche, plan, historique, reglages, legere) {
  const exercice = { ...fiche, series: plan.series, reps: plan.reps };
  const palier = palierPour(exercice, reglages);
  const derniere = dernierPassage(historique, exercice.nom);
  const proposition = legere
    ? proposerLeger(exercice, derniere, palier, reglages?.reductionLegere ?? REGLAGES_PAR_DEFAUT.reductionLegere)
    : proposer(exercice, derniere, palier);
  return {
    nom: exercice.nom,
    reps: exercice.reps,
    materiel: exercice.materiel,
    assistance: Boolean(exercice.assistance),
    palier,
    poids: proposition.poids,
    sets: proposition.reps.map((reps) => ({ reps, valide: false, poids: null, valideA: null })),
  };
}

export function creerSeance(type, historique, maintenant = new Date(), reglages = null) {
  const modele = PROGRAMME.find((seance) => seance.id === type);
  const legere = estSemaineLegere(reglages, historique, maintenant);
  return {
    id: String(maintenant.getTime()),
    type,
    date: dateLocale(maintenant),
    debut: maintenant.getTime(),
    legere,
    index: 0, // exercice affiché
    pausee: false,
    repos: null, // chrono de repos en cours
    exercices: modele.exercices.map((exercice) => ({
      ...preparerExercice(exercice, exercice, historique, reglages, legere),
      // L'exercice du programme, pour retrouver ses remplacements.
      origine: exercice.nom,
    })),
  };
}

const tousLesSets = (seance) => seance.exercices.flatMap((exercice) => exercice.sets);

export const nombreValidees = (seance) => tousLesSets(seance).filter((set) => set.valide).length;

export const nombreRestantes = (seance) => tousLesSets(seance).filter((set) => !set.valide).length;

// Ce qui est gardé pour toujours : uniquement les séries validées.
export function versSeanceTerminee(seance, maintenant = Date.now()) {
  const derniereValidation = Math.max(...tousLesSets(seance).map((set) => set.valideA ?? 0));
  const oubliee = derniereValidation > 0 && maintenant - derniereValidation > DELAI_OUBLI;
  // Si un même exercice apparaît deux fois (après un remplacement), ses
  // séries continuent à se numéroter : jamais deux fois le même numéro.
  const dejaNumerotees = new Map();
  return {
    id: seance.id,
    date: seance.date,
    type: seance.type,
    debut: seance.debut,
    fin: oubliee ? derniereValidation : maintenant,
    ...(seance.legere ? { legere: true } : {}),
    series: seance.exercices.flatMap((exercice) => {
      const decalage = dejaNumerotees.get(exercice.nom) ?? 0;
      dejaNumerotees.set(exercice.nom, decalage + exercice.sets.length);
      return exercice.sets
        .map((set, i) => ({ set, numero: decalage + i + 1 }))
        .filter(({ set }) => set.valide)
        .map(({ set, numero }) => ({
          exercice: exercice.nom,
          numero,
          poids: set.poids,
          reps: set.reps,
          corrigee: false,
        }));
    }),
  };
}
