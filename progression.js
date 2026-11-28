// LES CALCULS : poids proposé (progression double) et comparaisons.
// Ce fichier ne touche ni à l'écran ni à l'enregistrement.
import { PALIERS } from './programme.js';
import { formaterNombre, arrondir } from './formats.js';

// "6-8" donne { bas: 6, haut: 8 }.
export function bornes(fourchette) {
  const [bas, haut] = fourchette.split('-').map(Number);
  return { bas, haut };
}

// Le poids "de référence" d'un exercice : le plus utilisé sur les séries.
// En cas d'égalité, le plus lourd.
export function poidsPrincipal(series) {
  const compte = new Map();
  series.forEach(({ poids }) => compte.set(poids, (compte.get(poids) ?? 0) + 1));
  return [...compte].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

// Les séries faites la dernière fois sur cet exercice (ou null).
// "seances" doit être rangé de la plus ancienne à la plus récente.
export function dernierPassage(seances, nomExercice, avant = Infinity) {
  for (let i = seances.length - 1; i >= 0; i -= 1) {
    if (seances[i].debut >= avant) continue;
    const series = seances[i].series
      .filter((serie) => serie.exercice === nomExercice)
      .sort((a, b) => a.numero - b.numero);
    if (series.length > 0) return series;
  }
  return null;
}

// Le poids et les reps proposés pour aujourd'hui.
export function proposer(exercice, derniere, palier = PALIERS[exercice.materiel]) {
  const { bas, haut } = bornes(exercice.reps);
  const numeros = Array.from({ length: exercice.series }, (_, i) => i);

  // Première fois : poids de départ et bas de la fourchette.
  if (!derniere) {
    return { poids: exercice.poidsDepart ?? 0, reps: numeros.map(() => bas) };
  }

  const poids = poidsPrincipal(derniere);
  const reussi = derniere.length >= exercice.series && derniere.every((serie) => serie.reps >= haut);

  // Haut de la fourchette partout : un palier de plus, on repart du bas.
  if (reussi) {
    return { poids: arrondir(poids + palier), reps: numeros.map(() => bas) };
  }

  // Sinon : même poids, 1 rep de plus sur chaque série (sans dépasser le haut).
  return {
    poids,
    reps: numeros.map((i) => Math.min(haut, (derniere[i] ?? derniere.at(-1)).reps + 1)),
  };
}

// Compare aujourd'hui avec la dernière fois (écran de fin).
export function comparer(series, precedentes) {
  if (!precedentes) return { sens: 'neutre', texte: 'Première fois' };

  const total = (liste) => liste.reduce((somme, serie) => somme + serie.reps, 0);
  const ecartPoids = arrondir(poidsPrincipal(series) - poidsPrincipal(precedentes));
  const ecartReps = total(series) - total(precedentes);

  const ecart = ecartPoids !== 0 ? ecartPoids : ecartReps;
  if (ecart === 0) return { sens: 'neutre', texte: '= pareil' };

  const unite = ecartPoids !== 0 ? 'kg' : (Math.abs(ecart) > 1 ? 'reps' : 'rep');
  const valeur = `${ecart > 0 ? '+' : '−'}${formaterNombre(Math.abs(ecart))} ${unite}`;
  return ecart > 0
    ? { sens: 'hausse', texte: `↑ ${valeur}` }
    : { sens: 'neutre', texte: `↓ ${valeur}` };
}
