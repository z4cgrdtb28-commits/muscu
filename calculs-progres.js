// LES CALCULS DES PROGRÈS. Rien ici ne touche à l'écran.
import { PROGRAMME } from './programme.js';
import { arrondir, dateDepuisTexte, dateLocale } from './formats.js';

export const NOMBRE_SEMAINES = 5; // la semaine actuelle et les 4 précédentes

// Les 4 courbes de la maquette.
export const EXERCICES_SUIVIS = [
  { bouton: 'Couché', nom: 'Développé couché barre' },
  { bouton: 'Tractions', nom: 'Tractions', enReps: true },
  { bouton: 'Rowing', nom: 'Rowing haltère un bras' },
  { bouton: 'Élévations', nom: 'Élévations latérales poulie' },
];

export const MUSCLES = [
  { cle: 'pecs', nom: 'Pecs' },
  { cle: 'epaules', nom: 'Épaules' },
  { cle: 'dos', nom: 'Dos' },
  { cle: 'biceps', nom: 'Biceps' },
  { cle: 'triceps', nom: 'Triceps' },
  { cle: 'trapezes', nom: 'Trapèzes' },
];

// Pour chaque nom d'exercice : son matériel et ses muscles (liste du programme).
// Un remplacement travaille les mêmes muscles que l'exercice qu'il remplace.
const CATALOGUE = new Map();
PROGRAMME.flatMap((s) => s.exercices).forEach((e) => CATALOGUE.set(e.nom, e));
PROGRAMME.flatMap((s) => s.exercices).forEach((e) => {
  e.remplacements.forEach((r) => {
    if (!CATALOGUE.has(r.nom)) CATALOGUE.set(r.nom, { ...r, muscles: e.muscles });
  });
});

// ---------- Les semaines (du lundi au dimanche) ----------

const numeroDuJour = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
// Numéro de la semaine, sans se faire piéger par le changement d'heure.
const numeroDeSemaine = (d) => Math.floor((numeroDuJour(d) + 3) / 7); // le 1er janvier 1970 était un jeudi

// Les 5 lundis affichés sous les courbes.
export function lundisAffiches(aujourdhui) {
  const lundi = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() - ((aujourdhui.getDay() + 6) % 7), 12);
  return Array.from({ length: NOMBRE_SEMAINES }, (_, i) =>
    new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() - 7 * (NOMBRE_SEMAINES - 1 - i), 12));
}

// Case 0 à 4 d'une date, ou null si elle est hors des 5 semaines.
function caseDe(texte, aujourdhui) {
  const i = numeroDeSemaine(dateDepuisTexte(texte)) - numeroDeSemaine(aujourdhui) + NOMBRE_SEMAINES - 1;
  return i >= 0 && i < NOMBRE_SEMAINES ? i : null;
}

// La semaine légère (marquée à partir de l'étape 7) ne compte pas.
const utiles = (seances) => seances.filter((s) => !s.legere);

// ---------- Courbe d'un exercice ----------

export function courbeExercice({ nom, enReps }, seances, aujourdhui) {
  const valeurs = Array(NOMBRE_SEMAINES).fill(null);
  utiles(seances).forEach((seance) => {
    const i = caseDe(seance.date, aujourdhui);
    if (i === null) return;
    seance.series
      .filter((s) => s.exercice === nom && s.reps > 0)
      .forEach((s) => {
        const valeur = enReps ? s.reps : s.poids;
        if (valeurs[i] === null || valeur > valeurs[i]) valeurs[i] = valeur;
      });
  });
  const points = valeurs.map((valeur, i) => ({ i, valeur })).filter((p) => p.valeur !== null);
  const premier = points[0];
  const dernier = points.at(-1);
  return {
    unite: enReps ? 'reps' : 'kg',
    points,
    actuel: dernier?.valeur ?? null,
    // Écart depuis la première semaine disponible (null s'il n'y en a qu'une).
    ecart: points.length > 1 ? arrondir(dernier.valeur - premier.valeur) : null,
    depuis: premier?.i ?? null,
  };
}

// ---------- Progression par muscle ----------

// Poids du corps connu à cette date (ou la première pesée, faute de mieux).
function poidsDuCorps(pesees, date) {
  const avant = pesees.filter((p) => p.date <= date).at(-1);
  return (avant ?? pesees[0])?.kg ?? null;
}

// Force estimée = poids × (1 + reps / 30). Au poids du corps : corps + lest.
function forceEstimee(serie, fiche, corps) {
  if (serie.reps <= 0) return null;
  let poids = serie.poids;
  if (fiche.materiel === 'corps') {
    if (corps === null) return null;
    poids += corps;
  }
  return poids > 0 ? poids * (1 + serie.reps / 30) : null;
}

export function progressionMuscles(seances, pesees, aujourdhui) {
  // 1. La meilleure série de chaque semaine, pour chaque exercice.
  const meilleures = new Map();
  let manquePoidsDuCorps = false;
  utiles(seances).forEach((seance) => {
    const i = caseDe(seance.date, aujourdhui);
    if (i === null) return;
    seance.series.forEach((serie) => {
      const fiche = CATALOGUE.get(serie.exercice);
      // Machine d'assistance : plus de kg = plus facile, on ne la compte pas.
      if (!fiche || fiche.assistance) return;
      const corps = poidsDuCorps(pesees, seance.date);
      if (fiche.materiel === 'corps' && corps === null) manquePoidsDuCorps = true;
      const force = forceEstimee(serie, fiche, corps);
      if (force === null) return;
      if (!meilleures.has(serie.exercice)) meilleures.set(serie.exercice, Array(NOMBRE_SEMAINES).fill(null));
      const semaines = meilleures.get(serie.exercice);
      if (semaines[i] === null || force > semaines[i]) semaines[i] = force;
    });
  });

  // 2. Le gain de chaque exercice par rapport à sa première semaine.
  //    Une semaine sans l'exercice garde la dernière valeur connue.
  const gains = [];
  meilleures.forEach((semaines, nom) => {
    if (semaines.filter((v) => v !== null).length < 2) return;
    let reference = null;
    let derniere = null;
    const courbe = semaines.map((v) => {
      derniere = v ?? derniere;
      reference ??= v;
      return reference === null ? null : (derniere / reference - 1) * 100;
    });
    gains.push({ nom, muscles: CATALOGUE.get(nom).muscles, courbe });
  });

  // 3. Pour un muscle : la moyenne des gains de ses exercices.
  const muscles = MUSCLES.map((muscle) => {
    const siens = gains.filter((g) => g.muscles.includes(muscle.cle));
    const valeurs = Array.from({ length: NOMBRE_SEMAINES }, (_, i) => {
      const connus = siens.map((g) => g.courbe[i]).filter((v) => v !== null);
      if (connus.length === 0) return null;
      return Math.round(connus.reduce((a, b) => a + b, 0) / connus.length) + 0; // évite "-0"
    });
    return { ...muscle, valeurs, actuel: valeurs.at(-1), exercices: siens.map((g) => g.nom) };
  });

  return { muscles, manquePoidsDuCorps };
}

// ---------- À surveiller ----------
// Un exercice dont ni le poids ni les reps n'ont bougé sur 3 semaines
// différentes, et fait récemment.

export function aSurveiller(seances, aujourdhui) {
  const passages = new Map();
  utiles(seances).forEach((seance) => {
    const noms = new Set(seance.series.map((s) => s.exercice));
    noms.forEach((nom) => {
      const series = seance.series.filter((s) => s.exercice === nom);
      const poids = Math.max(...series.map((s) => s.poids));
      const reps = series.reduce((total, s) => total + s.reps, 0);
      if (!passages.has(nom)) passages.set(nom, []);
      passages.get(nom).push({
        date: seance.date,
        poids,
        meilleuresReps: Math.max(...series.map((s) => s.reps)),
        signature: `${poids}/${reps}`,
      });
    });
  });

  const bloques = [];
  passages.forEach((liste, nom) => {
    const dernier = liste.at(-1);
    const anciennete = numeroDuJour(aujourdhui) - numeroDuJour(dateDepuisTexte(dernier.date));
    if (anciennete > 10 || dateLocale(aujourdhui) < dernier.date) return;
    const semaines = new Set();
    for (let i = liste.length - 1; i >= 0 && liste[i].signature === dernier.signature; i -= 1) {
      semaines.add(numeroDeSemaine(dateDepuisTexte(liste[i].date)));
    }
    if (semaines.size >= 3) {
      bloques.push({ nom, poids: dernier.poids, reps: dernier.meilleuresReps, semaines: semaines.size });
    }
  });
  return bloques.sort((a, b) => b.semaines - a.semaines);
}

// ---------- Poids du corps ----------
// Zone idéale : prendre 1 à 2 kg par mois.

export const ZONE_IDEALE = { basse: 1, haute: 2, echelle: 3 };

export function resumeCorps(pesees) {
  const dernier = pesees.at(-1) ?? null;
  const precedent = pesees.at(-2) ?? null;
  const resume = { actuel: dernier?.kg ?? null, points: pesees.slice(-6), parMois: null, zone: null };
  if (!precedent) return resume;

  const jours = numeroDuJour(dateDepuisTexte(dernier.date)) - numeroDuJour(dateDepuisTexte(precedent.date));
  // Moins de 25 jours d'écart : trop court pour parler d'un rythme par mois.
  if (jours < 25) return resume;
  const mois = jours <= 35 ? 1 : jours / 30.44;
  resume.parMois = Math.round(((dernier.kg - precedent.kg) / mois) * 10) / 10;
  if (resume.parMois < ZONE_IDEALE.basse) resume.zone = 'sous';
  else if (resume.parMois > ZONE_IDEALE.haute) resume.zone = 'au-dessus';
  else resume.zone = 'dans';
  return resume;
}
