// LES CALCULS DE L'ACCUEIL. Rien ici ne touche à l'écran.
import { PROGRAMME, prochaineSeance } from './programme.js';
import { dernierPassage, poidsPrincipal } from './progression.js';
import { preparerExercice } from './seance.js';
import { estSemaineLegere } from './reglages.js';
import { arrondir, formaterNombre, dateLocale } from './formats.js';

// Numéro du jour, sans se faire piéger par le changement d'heure.
const numeroDuJour = (date) => Math.round(
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
);

// ---------- Phrase du jour ----------

// Une phrase par jour, dans l'ordre : le lundi commence à la première.
export function indexPhrase(date, nombre = 7) {
  const ecart = numeroDuJour(date) - numeroDuJour(new Date(2026, 0, 5)); // un lundi
  return ((ecart % nombre) + nombre) % nombre;
}

// ---------- Quelle séance montrer ? ----------

export function seanceAAfficher(date, seances, enCours) {
  if (enCours) {
    return { modele: PROGRAMME.find((s) => s.id === enCours.type), titre: 'Séance en cours', jour: null };
  }
  const dejaFaite = seances.some((s) => s.date === dateLocale(date));
  const duJour = PROGRAMME.find((s) => s.jour === date.getDay());
  if (duJour && !dejaFaite) return { modele: duJour, titre: 'Séance du jour', jour: null };

  const { seance, quand } = prochaineSeance(date);
  return { modele: seance, titre: 'Prochaine séance', jour: quand };
}

// "~1 h 15" : la moyenne de tes 3 dernières séances de ce type.
// Les durées anormales (essais, oublis) sont ignorées.
export function dureeEstimee(modele, seances) {
  const durees = seances
    .filter((s) => s.type === modele.id)
    .map((s) => (s.fin - s.debut) / 60000)
    .filter((minutes) => minutes >= 20 && minutes <= 180)
    .slice(-3);
  const moyenne = durees.length
    ? durees.reduce((somme, m) => somme + m, 0) / durees.length
    : modele.dureeIndicative;
  const minutes = Math.round(moyenne / 5) * 5;
  if (minutes < 60) return `~${minutes} min`;
  return `~${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

// ---------- Objectif du jour : le premier exercice de la séance ----------
// Renvoie : le nom, le nombre visé, son unité, et la dernière fois.

export function objectifDuJour(modele, seances, reglages, date = new Date()) {
  const exercice = modele.exercices[0];
  const derniere = dernierPassage(seances, exercice.nom);
  // Le même calcul que la séance (semaine légère comprise).
  const pret = preparerExercice(exercice, exercice, seances, reglages, estSemaineLegere(reglages, seances, date));
  const proposition = { poids: pret.poids, reps: pret.sets.map((s) => s.reps) };
  const auPoidsDuCorps = exercice.materiel === 'corps';
  const repsVisees = Math.min(...proposition.reps);
  const nom = exercice.nom;

  if (!derniere) {
    const enKilos = proposition.poids > 0;
    return {
      nom, valeur: enKilos ? proposition.poids : repsVisees, unite: enKilos ? 'kg' : 'reps', avant: null,
    };
  }

  const ancienPoids = poidsPrincipal(derniere);
  // La charge change (hausse, ou semaine légère) : c'est elle, l'objectif.
  if (arrondir(proposition.poids - ancienPoids) !== 0) {
    return {
      nom: auPoidsDuCorps ? `${nom} · lest` : nom,
      valeur: proposition.poids,
      unite: 'kg',
      avant: ancienPoids,
    };
  }
  // Sinon : une rep de plus sur la série la plus faible, au même poids.
  return {
    nom: proposition.poids > 0 ? `${nom} · ${formaterNombre(proposition.poids)} kg` : nom,
    valeur: repsVisees,
    unite: 'reps',
    avant: Math.min(...derniere.map((s) => s.reps)),
  };
}
