// L'ÉCRAN PROGRÈS : courbes, poids du corps, à surveiller, muscles.
import { listerSeances, listerPesees } from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { installerRappelExport } from './pesee.js';
import {
  EXERCICES_SUIVIS, ZONE_IDEALE, lundisAffiches, courbeExercice, progressionMuscles,
  aSurveiller, resumeCorps,
} from './calculs-progres.js';
import { formaterNombre, dateLocale, echapper } from './formats.js';

const signe = (nombre) => (nombre > 0 ? '+' : nombre < 0 ? '−' : '');
const avecSigne = (nombre) => `${signe(nombre)}${formaterNombre(Math.abs(nombre))}`;
const jourCourt = (date) => `${date.getDate()}/${String(date.getMonth() + 1).padStart(2, '0')}`;

// ---------- Le dessin d'une courbe ----------
// points : [{ i (semaine 0 à 4), valeur }] ; etiquette : texte du dernier point.

function courbe(points, etiquette, lundis, description) {
  const valeurs = points.map((p) => p.valeur);
  const min = Math.min(...valeurs);
  const ecart = Math.max(...valeurs) - min;
  const place = points.map((p) => ({
    x: 22 + p.i * 70.5,
    y: ecart ? 92 - ((p.valeur - min) / ecart) * 58 : 63,
  }));
  const ligne = place.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const dernier = place.at(-1);
  const aire = `${ligne} L${dernier.x} 112 L${place[0].x} 112 Z`;
  return `
    <svg class="p-courbe" viewBox="0 0 326 112" role="img" aria-label="${description}">
      <path class="p-reperes" d="M16 92H310M16 63H310M16 34H310"/>
      ${place.length > 1 ? `<path class="p-aire" d="${aire}"/><path class="p-ligne" d="${ligne}" pathLength="1"/>` : ''}
      ${place.map((p, i) => `<circle class="${i === place.length - 1 ? 'p-dernier' : 'p-point'}" cx="${p.x}" cy="${p.y}" r="${i === place.length - 1 ? 6 : 4}"/>`).join('')}
      <text x="${Math.min(dernier.x + 8, 318)}" y="${dernier.y - 13}">${etiquette}</text>
    </svg>
    <div class="p-semaines" aria-hidden="true">
      ${lundis.map((d, i) => `<span style="left: ${((22 + i * 70.5) / 326) * 100}%">${jourCourt(d)}</span>`).join('')}
    </div>`;
}

// ---------- 1. Un exercice ----------

function carteExercice(choisi, seances, lundis, aujourdhui) {
  const suivi = EXERCICES_SUIVIS[choisi];
  const data = courbeExercice(suivi, seances, aujourdhui);
  const periode = data.depuis === 0 ? 'en 1 mois' : `depuis le ${jourCourt(lundis[data.depuis ?? 0])}`;
  return `
    <section class="p-carte" aria-label="Progression par exercice">
      <div class="p-choix p-choix-exercices" role="tablist" aria-label="Choisir l’exercice">
        ${EXERCICES_SUIVIS.map((e, i) => `<button type="button" role="tab" aria-selected="${i === choisi}" data-exercice="${i}">${e.bouton}</button>`).join('')}
      </div>
      <div class="p-resume">
        <div>
          <span class="p-discret">${suivi.nom}${suivi.enReps ? ' · reps max' : ''}</span>
          <strong class="p-grand">${data.actuel === null ? '—' : formaterNombre(data.actuel)}<small> ${data.unite}</small></strong>
        </div>
        ${data.ecart === null ? '' : `<span class="p-ecart${data.ecart > 0 ? ' hausse' : ''}">${data.ecart === 0 ? 'Stable' : `${avecSigne(data.ecart)} ${data.unite}`} ${periode}</span>`}
      </div>
      ${data.points.length
    ? courbe(data.points, formaterNombre(data.actuel), lundis, `${suivi.nom} : ${data.points.map((p) => formaterNombre(p.valeur)).join(', ')} ${data.unite}`)
    : '<p class="p-vide">Pas encore fait ces 5 dernières semaines.</p>'}
    </section>`;
}

// ---------- 2. Poids du corps ----------

function courbePoids(points) {
  if (points.length < 2) return '';
  const valeurs = points.map((p) => p.kg);
  const min = Math.min(...valeurs);
  const ecart = Math.max(...valeurs) - min;
  const ligne = points.map((p, i) => {
    const x = 6 + (i * 288) / (points.length - 1);
    const y = ecart ? 44 - ((p.kg - min) / ecart) * 36 : 26;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const mois = (p) => new Date(`${p.date}T12:00`).toLocaleDateString('fr-FR', { month: 'short' });
  return `
    <svg class="p-courbe-poids" viewBox="0 0 300 52" role="img" aria-label="Pesées : ${valeurs.map(formaterNombre).join(', ')} kg">
      <path class="p-ligne" d="${ligne}" pathLength="1"/>
    </svg>
    <div class="p-bornes" aria-hidden="true"><span>${mois(points[0])}</span><span>${mois(points.at(-1))}</span></div>`;
}

function cartePoids({ actuel, points, parMois, zone }) {
  const textes = { sous: 'Sous la zone idéale', dans: 'Dans la zone idéale', 'au-dessus': 'Au-dessus de la zone idéale' };
  const position = parMois === null ? 0 : Math.min(1, Math.max(0, parMois / ZONE_IDEALE.echelle)) * 100;
  let attente = '';
  if (actuel === null) attente = 'Aucune pesée.';
  else if (parMois === null) attente = 'Le rythme s’affichera avec la pesée du mois suivant.';
  return `
    <section class="p-carte" aria-label="Poids du corps">
      <div class="p-ligne-titre">
        <h2>Poids du corps</h2>
        <strong class="p-moyen">${actuel === null ? '—' : `${formaterNombre(actuel)} kg`}</strong>
      </div>
      ${courbePoids(points)}
      ${parMois === null ? `<p class="p-vide">${attente}</p>` : `
        <p class="p-rythme"><strong>${avecSigne(parMois)} kg / mois</strong> · ${textes[zone]}</p>
        <div class="p-jauge" aria-hidden="true">
          <span class="p-zone"></span>
          <span class="p-repere" style="left: ${position}%"></span>
        </div>
        <p class="p-discret p-centre">Idéal : +1 à 2 kg par mois</p>`}
    </section>`;
}

// ---------- 3. À surveiller ----------

function carteSurveiller(bloques) {
  const lignes = bloques.slice(0, 3).map((b) => `
    <li>
      <span>${echapper(b.nom)}</span>
      <strong>${b.poids > 0 ? `${formaterNombre(b.poids)} kg` : `${b.reps} reps`} · ${b.semaines} sem.</strong>
    </li>`).join('');
  return `
    <section class="p-carte" aria-label="À surveiller">
      <h2>À surveiller</h2>
      ${bloques.length
    ? `<ul class="p-bloques">${lignes}</ul><p class="p-conseil">Même poids : vise 1 rep de plus.</p>`
    : '<p class="p-vide">Rien n’est bloqué.</p>'}
    </section>`;
}

// ---------- 4. Les muscles ----------

const pourcentage = (n) => `${avecSigne(n)} %`;

function tousLesMuscles(muscles) {
  const classes = muscles.filter((m) => m.actuel !== null).sort((a, b) => b.actuel - a.actuel);
  if (classes.length === 0) {
    return '<p class="p-vide">Il faut 2 semaines de séances pour comparer.</p>';
  }
  const maximum = Math.max(1, ...classes.map((m) => m.actuel));
  return `
    <div class="p-barres">
      ${classes.map((m, i) => `
        <button type="button" data-muscle="${m.cle}" aria-label="${m.nom} : ${pourcentage(m.actuel)}, voir le détail">
          <span class="p-nom">${m.nom}</span>
          <span class="p-piste"><span class="${i === 0 ? 'premier' : ''}" style="width: ${Math.max(0, (m.actuel / maximum) * 100)}%"></span></span>
          <strong>${pourcentage(m.actuel)}</strong>
        </button>`).join('')}
    </div>`;
}

function unMuscle(muscle, lundis) {
  if (muscle.actuel === null) {
    return '<p class="p-vide">Pas encore assez de séances pour ce muscle.</p>';
  }
  const points = muscle.valeurs.map((valeur, i) => ({ i, valeur })).filter((p) => p.valeur !== null);
  return `
    <strong class="p-grand">${pourcentage(muscle.actuel)}</strong>
    ${courbe(points, pourcentage(muscle.actuel), lundis, `${muscle.nom} : ${points.map((p) => pourcentage(p.valeur)).join(', ')}`)}
    <div class="p-sources">
      <span class="p-discret">Calculé avec</span>
      <ul>${muscle.exercices.map((nom) => `<li>${echapper(nom)}</li>`).join('')}</ul>
    </div>`;
}

function carteMuscles({ muscles, manquePoidsDuCorps }, choisi, lundis) {
  const boutons = [{ cle: 'tout', nom: 'Tout' }, ...muscles];
  return `
    <section class="p-carte" aria-label="Progression par muscle">
      <div class="p-ligne-titre"><h2>Muscles</h2><span class="p-discret">sur 1 mois</span></div>
      <div class="p-choix" role="tablist" aria-label="Choisir le muscle">
        ${boutons.map((m) => `<button type="button" role="tab" aria-selected="${m.cle === choisi}" data-muscle="${m.cle}">${m.nom}</button>`).join('')}
      </div>
      ${choisi === 'tout' ? tousLesMuscles(muscles) : unMuscle(muscles.find((m) => m.cle === choisi), lundis)}
      ${manquePoidsDuCorps ? '<p class="p-conseil">Saisis ton poids du corps dans les Réglages pour compter les tractions et les dips.</p>' : ''}
    </section>`;
}

// ---------- L'écran ----------

export async function afficherProgres(ecran, parametre, estActuel) {
  const [seances, pesees, reglages] = await Promise.all([listerSeances(), listerPesees(), lireReglages()]);
  if (!estActuel()) return null;

  const aujourdhui = new Date();
  const lundis = lundisAffiches(aujourdhui);
  const muscles = progressionMuscles(seances, pesees, aujourdhui);
  let exercice = 0;
  let muscle = 'tout';

  const nomMois = aujourdhui.toLocaleDateString('fr-FR', { month: 'long' });
  const prefixe = dateLocale(aujourdhui).slice(0, 7);
  const ceMois = seances.filter((s) => s.date.startsWith(prefixe)).length;

  ecran.innerHTML = `
    <div class="progres">
      <header class="entete">
        <span class="surtitre">${nomMois.charAt(0).toUpperCase()}${nomMois.slice(1)} · ${ceMois} séance${ceMois > 1 ? 's' : ''}</span>
        <h1 class="titre">Progrès</h1>
      </header>
      <div data-place="exercice">${carteExercice(exercice, seances, lundis, aujourdhui)}</div>
      ${cartePoids(resumeCorps(pesees))}
      ${carteSurveiller(aSurveiller(seances, aujourdhui))}
      <div data-place="muscles">${carteMuscles(muscles, muscle, lundis)}</div>
      <div data-place="rappel"></div>
    </div>`;

  const racine = ecran.firstElementChild;
  installerRappelExport(racine.querySelector('[data-place="rappel"]'), { seances, pesees, reglages });
  racine.addEventListener('click', (evenement) => {
    // On ne redessine que la carte touchée : le reste ne bouge pas.
    const boutonExercice = evenement.target.closest('[data-exercice]');
    if (boutonExercice) {
      exercice = Number(boutonExercice.dataset.exercice);
      racine.querySelector('[data-place="exercice"]').innerHTML = carteExercice(exercice, seances, lundis, aujourdhui);
      return;
    }
    const boutonMuscle = evenement.target.closest('[data-muscle]');
    if (boutonMuscle) {
      muscle = boutonMuscle.dataset.muscle;
      racine.querySelector('[data-place="muscles"]').innerHTML = carteMuscles(muscles, muscle, lundis);
    }
  });
  return null;
}
