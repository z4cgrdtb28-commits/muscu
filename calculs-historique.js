// LES CALCULS DE L'HISTORIQUE. Rien ici ne touche à l'écran.
import { PROGRAMME } from './programme.js';
import { dateLocale } from './formats.js';

export const seancePrevue = (date) => PROGRAMME.find((s) => s.jour === date.getDay()) ?? null;

// Le calendrier d'un mois (mois : 0 = janvier).
// Un jour prévu, passé et sans séance est "raté", mais seulement à partir de
// ta toute première séance. Une séance rattrapée un autre jour ne l'efface pas.
export function calendrierDuMois(annee, mois, seances, aujourdhui) {
  const texteAujourdhui = dateLocale(aujourdhui);
  const debutSuivi = seances[0]?.date ?? null;
  const nombreJours = new Date(annee, mois + 1, 0).getDate();
  // Nombre de cases vides avant le 1er (la semaine commence le lundi).
  const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7;

  const jours = Array.from({ length: nombreJours }, (_, i) => {
    const date = new Date(annee, mois, i + 1, 12);
    const texte = dateLocale(date);
    const faites = seances.filter((s) => s.date === texte);
    const prevue = seancePrevue(date);
    let etat = 'repos';
    if (faites.length > 0) etat = 'faite';
    else if (prevue && texte === texteAujourdhui) etat = 'a-faire';
    else if (prevue && debutSuivi && texte >= debutSuivi && texte < texteAujourdhui) etat = 'ratee';
    return { numero: i + 1, date, texte, faites, prevue, etat, estAujourdhui: texte === texteAujourdhui };
  });

  return {
    decalage,
    jours,
    faites: jours.reduce((total, j) => total + j.faites.length, 0),
    prevues: jours.filter((j) => j.prevue).length,
    ratees: jours.filter((j) => j.etat === 'ratee').length,
  };
}

// Le jour montré à l'ouverture d'un mois : aujourd'hui s'il compte,
// sinon le dernier jour où il s'est passé quelque chose.
export function jourParDefaut(calendrier) {
  const aujourdhui = calendrier.jours.find((j) => j.estAujourdhui && j.etat !== 'repos');
  const dernier = [...calendrier.jours].reverse().find((j) => j.etat !== 'repos');
  return (aujourdhui ?? dernier)?.texte ?? null;
}

// Les séries d'une séance, regroupées par exercice, dans l'ordre fait.
export function exercicesDeLaSeance(seance) {
  const noms = [...new Set(seance.series.map((s) => s.exercice))];
  return noms.map((nom) => {
    const series = seance.series
      .filter((s) => s.exercice === nom)
      .sort((a, b) => a.numero - b.numero);
    return {
      nom,
      series,
      memePoids: series.every((s) => s.poids === series[0].poids),
      corrige: series.some((s) => s.corrigee),
    };
  });
}

// Renvoie une copie de la séance avec les corrections d'un exercice.
// Seules les séries réellement modifiées sont marquées "corrigées".
export function appliquerCorrection(seance, nom, corrections) {
  return {
    ...seance,
    series: seance.series.map((serie) => {
      if (serie.exercice !== nom) return serie;
      const nouvelle = corrections.find((c) => c.numero === serie.numero);
      if (!nouvelle || (nouvelle.poids === serie.poids && nouvelle.reps === serie.reps)) return serie;
      return { ...serie, poids: nouvelle.poids, reps: nouvelle.reps, corrigee: true };
    }),
  };
}
