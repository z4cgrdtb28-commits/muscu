// LA SÉANCE : sa création, son contenu, et ce qu'on enregistre à la fin.
import { PROGRAMME } from './programme.js';
import { proposer, dernierPassage } from './progression.js';
import { dateLocale } from './formats.js';
import { palierPour } from './reglages.js';

// Au-delà de ce délai après la dernière série, on considère que la séance
// s'est arrêtée à cette dernière série (utile après "Reprendre plus tard").
const DELAI_OUBLI = 30 * 60 * 1000;

export function creerSeance(type, historique, maintenant = new Date(), reglages = null) {
  const modele = PROGRAMME.find((seance) => seance.id === type);
  return {
    id: String(maintenant.getTime()),
    type,
    date: dateLocale(maintenant),
    debut: maintenant.getTime(),
    index: 0, // exercice affiché
    pausee: false,
    repos: null, // chrono de repos en cours
    exercices: modele.exercices.map((exercice) => {
      const palier = palierPour(exercice, reglages);
      const proposition = proposer(exercice, dernierPassage(historique, exercice.nom), palier);
      return {
        nom: exercice.nom,
        reps: exercice.reps,
        materiel: exercice.materiel,
        palier,
        poids: proposition.poids,
        sets: proposition.reps.map((reps) => ({ reps, valide: false, poids: null, valideA: null })),
      };
    }),
  };
}

const tousLesSets = (seance) => seance.exercices.flatMap((exercice) => exercice.sets);

export const nombreValidees = (seance) => tousLesSets(seance).filter((set) => set.valide).length;

export const nombreRestantes = (seance) => tousLesSets(seance).filter((set) => !set.valide).length;

// Ce qui est gardé pour toujours : uniquement les séries validées.
export function versSeanceTerminee(seance, maintenant = Date.now()) {
  const derniereValidation = Math.max(...tousLesSets(seance).map((set) => set.valideA ?? 0));
  const oubliee = derniereValidation > 0 && maintenant - derniereValidation > DELAI_OUBLI;
  return {
    id: seance.id,
    date: seance.date,
    type: seance.type,
    debut: seance.debut,
    fin: oubliee ? derniereValidation : maintenant,
    series: seance.exercices.flatMap((exercice) => exercice.sets
      .map((set, i) => ({ set, numero: i + 1 }))
      .filter(({ set }) => set.valide)
      .map(({ set, numero }) => ({
        exercice: exercice.nom,
        numero,
        poids: set.poids,
        reps: set.reps,
        corrigee: false,
      }))),
  };
}
