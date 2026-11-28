// LES CALCULS DE "MA SEMAINE" ET DE L'APERÇU DES EXERCICES.
import { PROGRAMME } from './programme.js';
import { proposer, dernierPassage } from './progression.js';
import { palierPour } from './reglages.js';
import { arrondir, formaterNombre, formaterDureeSeance, dateLocale } from './formats.js';

const ajouterJours = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
const lundiDe = (date) => ajouterJours(date, -((date.getDay() + 6) % 7));
const seancePrevue = (date) => PROGRAMME.find((s) => s.jour === date.getDay()) ?? null;

// Les 7 jours de la semaine (lundi → dimanche).
// Un jour prévu, passé et sans séance est "raté", mais seulement après ta
// toute première séance enregistrée.
export function joursDeLaSemaine(date, seances) {
  const aujourdhui = dateLocale(date);
  const debutSuivi = seances[0]?.date ?? null;
  const lundi = lundiDe(date);

  return Array.from({ length: 7 }, (_, i) => {
    const jour = ajouterJours(lundi, i);
    const texte = dateLocale(jour);
    const faites = seances.filter((s) => s.date === texte);
    const prevue = seancePrevue(jour);
    let etat = 'repos';
    if (faites.length > 0) etat = 'faite';
    else if (prevue && texte >= aujourdhui) etat = 'prevue';
    else if (prevue && debutSuivi && texte >= debutSuivi) etat = 'ratee';
    return { date: jour, texte, faites, prevue, etat, estAujourdhui: texte === aujourdhui };
  });
}

// La série : nombre de jours prévus réussis d'affilée.
// La séance d'aujourd'hui, pas encore faite, ne casse pas la série.
export function serieEnCours(date, seances) {
  if (seances.length === 0) return 0;
  const aujourdhui = dateLocale(date);
  const joursFaits = new Set(seances.map((s) => s.date));
  const debut = seances[0].date;
  let total = 0;
  for (let jour = date; dateLocale(jour) >= debut; jour = ajouterJours(jour, -1)) {
    const texte = dateLocale(jour);
    if (!seancePrevue(jour)) continue;
    if (joursFaits.has(texte)) total += 1;
    else if (texte !== aujourdhui) break;
  }
  return total;
}

const poidsMaximum = (seances) => {
  const maximums = new Map();
  seances.forEach((seance) => seance.series.forEach(({ exercice, poids }) => {
    maximums.set(exercice, Math.max(maximums.get(exercice) ?? 0, poids));
  }));
  return maximums;
};

export function formaterVolume(kilos) {
  if (kilos < 1000) return `${Math.round(kilos)} kg`;
  return `${formaterNombre(Math.round(kilos / 100) / 10)} t`;
}

// Temps, volume (kg × reps) et records battus cette semaine.
export function chiffresDeLaSemaine(date, seances) {
  const debut = dateLocale(lundiDe(date));
  const fin = dateLocale(ajouterJours(lundiDe(date), 6));
  const semaine = seances.filter((s) => s.date >= debut && s.date <= fin);
  const avant = poidsMaximum(seances.filter((s) => s.date < debut));
  const pendant = poidsMaximum(semaine);

  const duree = semaine.reduce((somme, s) => somme + (s.fin - s.debut), 0);
  const volume = semaine.reduce(
    (somme, s) => somme + s.series.reduce((total, x) => total + x.poids * x.reps, 0), 0,
  );
  // Un record ne compte que si l'exercice avait déjà été fait avant.
  const records = [...pendant].filter(([nom, poids]) => avant.has(nom) && poids > avant.get(nom)).length;

  return {
    seances: semaine.length,
    objectif: PROGRAMME.length,
    temps: semaine.length ? formaterDureeSeance(duree) : '0 min',
    volume: formaterVolume(arrondir(volume)),
    records,
  };
}

// Pour chaque exercice : ce qui a été fait la dernière fois, et ce qui sera proposé.
export function apercuExercices(modele, seances, reglages) {
  return modele.exercices.map((exercice) => {
    const derniere = dernierPassage(seances, exercice.nom);
    const proposition = proposer(exercice, derniere, palierPour(exercice, reglages));
    const charge = (poids) => `${exercice.materiel === 'corps' ? 'lest ' : ''}${formaterNombre(poids)} kg`;

    let avant = 'Pas encore fait';
    if (derniere) {
      const memePoids = derniere.every((s) => s.poids === derniere[0].poids);
      avant = memePoids
        ? `${charge(derniere[0].poids)} · ${derniere.map((s) => s.reps).join(', ')} reps`
        : derniere.map((s) => `${formaterNombre(s.poids)} kg × ${s.reps}`).join(' · ');
    }

    return {
      nom: exercice.nom,
      series: exercice.series,
      reps: exercice.reps,
      materiel: exercice.materiel,
      derniere: avant,
      prochaine: `${charge(proposition.poids)} · ${proposition.reps.join(', ')} reps`,
    };
  });
}
