// LES CALCULS DE L'ACCUEIL. Rien ici ne touche à l'écran.
import { PROGRAMME, prochaineSeance } from './programme.js';
import { proposer, dernierPassage, poidsPrincipal } from './progression.js';
import { palierPour } from './reglages.js';
import { arrondir, formaterNombre, dateLocale, dateDepuisTexte } from './formats.js';

// Numéro du jour, sans se faire piéger par le changement d'heure.
const numeroDuJour = (date) => Math.round(
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
);
const jourSemaine = (date) => (date.getDay() + 6) % 7; // 0 = lundi

// ---------- Phrase du jour ----------

// Une phrase par jour, dans l'ordre : le lundi commence à la première.
export function indexPhrase(date, nombre = 7) {
  const ecart = numeroDuJour(date) - numeroDuJour(new Date(2026, 0, 5)); // un lundi
  return ((ecart % nombre) + nombre) % nombre;
}

// ---------- Grande carte : quelle séance montrer ? ----------

export function seanceAAfficher(date, seances, enCours) {
  if (enCours) {
    return { modele: PROGRAMME.find((s) => s.id === enCours.type), etiquette: 'Séance en cours' };
  }
  const dejaFaite = seances.some((s) => s.date === dateLocale(date));
  const duJour = PROGRAMME.find((s) => s.jour === date.getDay());
  if (duJour && !dejaFaite) return { modele: duJour, etiquette: 'Séance du jour' };

  const { seance, quand } = prochaineSeance(date);
  return { modele: seance, etiquette: `Prochaine séance · ${quand}` };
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

// ---------- Compteur du mois ----------

export function bilanDuMois(date, seances) {
  // Le 1er du mois, on montre le bilan du mois qui vient de finir.
  const estBilan = date.getDate() === 1;
  const reference = estBilan
    ? new Date(date.getFullYear(), date.getMonth(), 0)
    : date;
  const annee = reference.getFullYear();
  const mois = reference.getMonth();
  const nomMois = reference.toLocaleDateString('fr-FR', { month: 'long' });
  const prefixe = dateLocale(new Date(annee, mois, 1)).slice(0, 7);
  const duMois = seances.filter((s) => s.date.startsWith(prefixe));

  // Les semaines (lundi → dimanche) qui contiennent des jours prévus.
  const semaines = new Map();
  const nombreJours = new Date(annee, mois + 1, 0).getDate();
  const lundiDe = (d) => numeroDuJour(d) - jourSemaine(d);
  let prevues = 0;
  for (let jour = 1; jour <= nombreJours; jour += 1) {
    const d = new Date(annee, mois, jour);
    if (!PROGRAMME.some((s) => s.jour === d.getDay())) continue;
    prevues += 1;
    semaines.set(lundiDe(d), 0);
  }
  duMois.forEach((s) => {
    const lundi = lundiDe(dateDepuisTexte(s.date));
    semaines.set(lundi, (semaines.get(lundi) ?? 0) + 1);
  });

  const lundiActuel = lundiDe(date);
  const barres = [...semaines]
    .sort((a, b) => a[0] - b[0])
    .map(([lundi, faites]) => {
      let etat = 'passee';
      if (!estBilan && lundi === lundiActuel) etat = 'courante';
      if (!estBilan && lundi > lundiActuel) etat = 'future';
      return { faites, etat };
    });

  let titre = 'Séances ce mois';
  if (estBilan) titre = /^[aeiouéè]/i.test(nomMois) ? `Bilan d’${nomMois}` : `Bilan de ${nomMois}`;
  // "Ce mois", ou le nom du mois terminé quand on montre son bilan.
  const nomCourt = estBilan ? `${nomMois.charAt(0).toUpperCase()}${nomMois.slice(1)}` : 'Ce mois';
  return { titre, nomCourt, faites: duMois.length, prevues, barres };
}

// ---------- Objectif du jour : le premier exercice de la séance ----------

export function objectifDuJour(modele, seances, reglages) {
  const exercice = modele.exercices[0];
  const derniere = dernierPassage(seances, exercice.nom);
  const palier = palierPour(exercice, reglages);
  const proposition = proposer(exercice, derniere, palier);
  const auPoidsDuCorps = exercice.materiel === 'corps';
  const repsVisees = Math.min(...proposition.reps);
  const kg = (nombre) => `${formaterNombre(nombre)} kg`;
  const reps = (nombre) => `${nombre} rep${nombre > 1 ? 's' : ''}`;
  const complement = exercice.texteObjectif;

  if (!derniere) {
    return {
      derniere: 'Première fois',
      valeur: proposition.poids > 0 ? kg(proposition.poids) : reps(repsVisees),
      complement,
    };
  }

  const ancienPoids = poidsPrincipal(derniere);
  // La charge augmente : c'est elle, l'objectif.
  if (arrondir(proposition.poids - ancienPoids) > 0) {
    return {
      derniere: `Dernière fois : ${kg(ancienPoids)}${auPoidsDuCorps ? ' de lest' : ''}`,
      valeur: kg(proposition.poids),
      complement: auPoidsDuCorps ? `de lest ${complement}` : complement,
    };
  }
  // Sinon : une rep de plus sur la série la plus faible.
  return {
    derniere: `Dernière fois : ${reps(Math.min(...derniere.map((s) => s.reps)))}`,
    valeur: reps(repsVisees),
    complement,
  };
}

// ---------- Poids du corps ----------

export function resumePoids(pesees) {
  const derniere = pesees.at(-1);
  if (!derniere) return { valeur: '—', texte: 'Aucune pesée', courbe: [] };

  const courbe = pesees.slice(-6).map((p) => p.kg);
  const valeur = `${formaterNombre(derniere.kg)} kg`;
  const precedente = pesees.at(-2);
  if (!precedente) return { valeur, texte: 'Premier poids', courbe };

  const ecart = arrondir(derniere.kg - precedente.kg);
  const avant = dateDepuisTexte(precedente.date);
  const jours = numeroDuJour(dateDepuisTexte(derniere.date)) - numeroDuJour(avant);
  // "ce mois" seulement si les deux pesées sont espacées d'environ un mois.
  const depuis = jours >= 25 && jours <= 35
    ? 'ce mois'
    : `depuis le ${avant.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace(/^1 /, '1er ')}`;
  const signe = ecart > 0 ? '+' : '−';
  const texte = ecart === 0 ? `Stable ${depuis}` : `${signe}${formaterNombre(Math.abs(ecart))} kg ${depuis}`;
  return { valeur, texte, courbe };
}
