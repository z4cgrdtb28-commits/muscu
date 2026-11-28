// DES DONNÉES D'EXEMPLE (inventées) pour tester l'appli.
// Environ 5 semaines de séances et 3 pesées, marquées "exemple: true".
// (Ce fichier et son bouton pourront être retirés à la fin du projet.)
import { PROGRAMME } from './programme.js';
import { creerSeance, versSeanceTerminee } from './seance.js';
import { dateLocale } from './formats.js';

// Poids de la toute première séance d'exemple (0 = poids du corps sans lest).
const DEPART = {
  'Développé couché barre': 55,
  'Développé incliné haltères': 20,
  'Développé militaire haltères assis': 18,
  'Élévations latérales haltères': 8,
  'Extension triceps corde': 20,
  'Tractions': 0,
  'Rowing machine poitrine appuyée': 45,
  'Tirage horizontal prise serrée': 50,
  'Face pull': 17.5,
  'Haussements d’épaules haltères': 24,
  'Curl barre EZ': 22.5,
  'Développé incliné machine': 45,
  'Développé épaules machine': 35,
  'Élévations latérales poulie': 5,
  'Dips': 0,
  'Écarté poulie vis-à-vis': 10,
  'Extension triceps au-dessus de la tête': 17.5,
  'Tirage vertical prise large': 50,
  'Rowing haltère un bras': 22,
  'Pull-over poulie': 22.5,
  'Oiseau machine': 25,
  'Curl incliné haltères': 10,
  'Curl marteau': 12,
};

// Cet exercice ne bouge pas : il servira à tester "À surveiller".
const BLOQUE = 'Développé militaire haltères assis';

export function genererExemples(aujourdhui, reglages = null) {
  // Les jours d'entraînement des 35 derniers jours, sans aujourd'hui.
  const jours = [];
  for (let recul = 35; recul >= 1; recul -= 1) {
    const date = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() - recul, 18, 0);
    const modele = PROGRAMME.find((s) => s.jour === date.getDay());
    if (modele) jours.push({ date, type: modele.id });
  }
  // Une séance ratée : l'avant-dernier vendredi.
  const vendredis = jours.filter((j) => j.type === 'TB');
  const ratee = vendredis.at(-2);

  const seances = [];
  jours.filter((j) => j !== ratee).forEach(({ date, type }, numero) => {
    const seance = creerSeance(type, seances, date, reglages);
    const fin = date.getTime() + (65 + (numero % 4) * 4) * 60000;
    // Combien de fois cette séance a déjà été faite.
    const passages = seances.filter((s) => s.type === type).length;

    seance.exercices.forEach((exercice, rang) => {
      const dejaFait = seances.some((s) => s.series.some((serie) => serie.exercice === exercice.nom));
      if (!dejaFait) exercice.poids = DEPART[exercice.nom] ?? 0;

      exercice.sets.forEach((set, i) => {
        // De temps en temps, la dernière série a une rep de moins.
        const fatigue = i === exercice.sets.length - 1 && (passages + rang) % 4 === 3;
        if (fatigue) set.reps = Math.max(1, set.reps - 1);
        if (exercice.nom === BLOQUE) {
          exercice.poids = DEPART[BLOQUE];
          set.reps = [9, 8, 8][i] ?? 8;
        }
        Object.assign(set, { valide: true, poids: exercice.poids, valideA: fin - 60000 });
      });
    });

    seances.push({ ...versSeanceTerminee(seance, fin), id: `exemple-${date.getTime()}`, exemple: true });
  });

  // Une pesée le 1er de chacun des 3 derniers mois.
  const pesees = [64.5, 66, 67.5].map((kg, i) => ({
    date: dateLocale(new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - 2 + i, 1)),
    kg,
    exemple: true,
  }));

  return { seances, pesees };
}
