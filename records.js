// LES RECORDS. Un record = le poids le plus lourd validé sur au moins une
// série. Les kg d'une machine d'assistance sont une aide : pas de record.
import { trouverExercice } from './programme.js';

const compte = (serie) => serie.reps > 0 && !trouverExercice(serie.exercice).assistance;

// Pour chaque exercice : son poids maximum dans ces séances.
export function maximums(seances) {
  const resultat = new Map();
  seances.forEach((seance) => seance.series.filter(compte).forEach(({ exercice, poids }) => {
    resultat.set(exercice, Math.max(resultat.get(exercice) ?? 0, poids));
  }));
  return resultat;
}

// Les records battus par une séance terminée. La toute première fois sur un
// exercice n'est pas un record : il n'y a rien à battre.
export function recordsBattus(seance, historique) {
  const avant = maximums(historique.filter((s) => s.debut < seance.debut));
  return [...maximums([seance])]
    .filter(([nom, poids]) => avant.has(nom) && poids > avant.get(nom))
    .map(([nom, poids]) => ({ nom, poids, ancien: avant.get(nom) }));
}

// Pendant la séance : le nouveau record sur cet exercice, ou null.
export function recordEnCours(seanceEnCours, nom, avant) {
  if (!avant.has(nom)) return null;
  const validees = seanceEnCours.exercices
    .filter((e) => e.nom === nom)
    .flatMap((e) => e.sets.filter((s) => s.valide));
  const series = validees.map((s) => ({ exercice: nom, poids: s.poids, reps: s.reps }));
  const poids = maximums([{ series }]).get(nom);
  return poids > avant.get(nom) ? { poids, ancien: avant.get(nom) } : null;
}
