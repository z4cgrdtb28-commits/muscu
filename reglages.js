// LES RÉGLAGES : valeurs par défaut, vérification et cycle de 7 semaines.
import { PALIERS } from './programme.js';
import { lireReglagesBruts } from './base-de-donnees.js';
import { dateDepuisTexte, estUneDate } from './formats.js';

export const DUREE_CYCLE = 7;

export const REGLAGES_PAR_DEFAUT = {
  prenom: '', // saisi sur le téléphone, jamais écrit dans le code
  debutCycle: null, // null = la date de la première séance
  reductionLegere: 20, // % retiré en semaine légère (appliqué à l'étape 7)
  paliers: {}, // uniquement les paliers que tu as changés
  derniereSauvegarde: null,
};

const entre = (nombre, minimum, maximum) =>
  typeof nombre === 'number' && nombre >= minimum && nombre <= maximum;

// Ne garde que des valeurs correctes (utile aussi pour un fichier importé).
export function nettoyerReglages(brut) {
  const source = brut ?? {};
  const paliers = Object.fromEntries(
    Object.entries(source.paliers ?? {}).filter(([, valeur]) => entre(valeur, 0.25, 50)),
  );
  return {
    prenom: typeof source.prenom === 'string' ? source.prenom.slice(0, 30) : '',
    debutCycle: estUneDate(source.debutCycle) ? source.debutCycle : null,
    reductionLegere: entre(source.reductionLegere, 0, 90)
      ? source.reductionLegere
      : REGLAGES_PAR_DEFAUT.reductionLegere,
    paliers,
    derniereSauvegarde: estUneDate(source.derniereSauvegarde) ? source.derniereSauvegarde : null,
  };
}

export async function lireReglages() {
  return nettoyerReglages(await lireReglagesBruts());
}

// Le palier d'un exercice : le tien s'il existe, sinon celui du matériel.
export const palierPour = (exercice, reglages) =>
  reglages?.paliers?.[exercice.nom] ?? PALIERS[exercice.materiel];

// Sommes-nous en semaine légère (la 7e du cycle) ?
export function estSemaineLegere(reglages, seances, date) {
  const debut = reglages?.debutCycle ?? seances[0]?.date;
  return Boolean(debut) && semaineDuCycle(debut, date) === DUREE_CYCLE;
}

// Numéro de la semaine du cycle (1 à 7), en semaines du lundi au dimanche.
// Un cycle qui commence un samedi ou un dimanche démarre le lundi suivant.
export function semaineDuCycle(debut, date) {
  const jours = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const premier = dateDepuisTexte(debut);
  const jourSemaine = (premier.getDay() + 6) % 7; // 0 = lundi, 6 = dimanche
  const premierLundi = jours(premier) + (jourSemaine >= 5 ? 7 - jourSemaine : -jourSemaine);
  const semaines = Math.floor((jours(date) - premierLundi) / 7);
  return semaines < 0 ? 1 : (semaines % DUREE_CYCLE) + 1;
}
