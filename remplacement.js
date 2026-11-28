// "MACHINE PRISE ?" : remplacer un exercice pendant la séance.
// Le remplacement est enregistré sous son vrai nom, avec son propre historique.
import { PROGRAMME } from './programme.js';
import { preparerExercice } from './seance.js';

const NOMS_MUSCLES = {
  pecs: 'pectoraux', triceps: 'triceps', epaules: 'épaules', dos: 'dos', biceps: 'biceps', trapezes: 'trapèzes',
};

// L'exercice du programme à l'origine de cette ligne.
const originalDe = (exercice) => PROGRAMME.flatMap((s) => s.exercices)
  .find((e) => e.nom === (exercice.origine ?? exercice.nom));

// Les choix proposés : les remplacements, et l'exercice prévu si on l'a quitté.
export function choixDeRemplacement(exercice) {
  const original = originalDe(exercice);
  if (!original) return { muscles: '', choix: [] };
  return {
    muscles: original.muscles.map((m) => NOMS_MUSCLES[m]).join(' et '),
    choix: [original, ...original.remplacements]
      .filter((c) => c.nom !== exercice.nom)
      .map((c) => ({ ...c, prevu: c.nom === original.nom })),
  };
}

export const seriesRestantes = (exercice) => exercice.sets.filter((set) => !set.valide).length;

// Remplace l'exercice affiché. S'il a déjà des séries validées, elles restent
// à son nom, et le remplaçant prend seulement les séries qui restent.
export function remplacer(seance, index, choix, historique, reglages) {
  const ancien = seance.exercices[index];
  const restantes = seriesRestantes(ancien);
  const original = originalDe(ancien);
  if (restantes === 0 || !original) return;

  const fiche = {
    nom: choix.nom,
    materiel: choix.materiel,
    assistance: choix.assistance,
    poidsDepart: choix.poidsDepart,
  };
  const nouveau = {
    ...preparerExercice(fiche, { series: restantes, reps: ancien.reps }, historique, reglages, seance.legere),
    origine: original.nom,
  };

  if (restantes === ancien.sets.length) {
    seance.exercices[index] = nouveau;
    if (seance.repos?.exercice === index) seance.repos = null;
    return;
  }

  ancien.sets = ancien.sets.filter((set) => set.valide);
  seance.exercices.splice(index + 1, 0, nouveau);
  seance.index = index + 1;
  // Le chrono en cours reste, mais ses repères ont pu changer de place.
  if (seance.repos?.exercice > index) seance.repos.exercice += 1;
  else if (seance.repos?.exercice === index) seance.repos.serie = null;
}
