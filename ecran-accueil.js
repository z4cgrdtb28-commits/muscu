// L'ÉCRAN D'ACCUEIL, d'après la maquette "muscu-design".
// De haut en bas : bonjour, objectif du jour, phrase du jour, séance.
import { ICONE_PERSONNE, icone } from './icones.js';
import { listerSeances, listerPesees, lireSeanceEnCours } from './base-de-donnees.js';
import { installerPesee } from './pesee.js';
import { lireReglages } from './reglages.js';
import { demarrerSeance } from './demarrer-seance.js';
import { indexPhrase, seanceAAfficher, dureeEstimee, objectifDuJour } from './calculs-accueil.js';
import { PHRASES } from './phrases.js';
import { formaterNombre, arrondir, dateLocale, echapper } from './formats.js';

const ICONE_FLAMME = 'M8.500 14.500A2.500 2.500 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.500 2 4.900 4 6.500 2 1.600 3 3.500 3 5.500a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.500 2.500 0 0 0 2.500 2.500z';
const ICONE_HALTERE = 'M14.4 14.4 9.6 9.6M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z';
const ICONE_HORLOGE = 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 6v6l4 2';
const ICONE_CALENDRIER = 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4';
const LECTURE = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg>';

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const unites = (nombre, unite) => (unite === 'reps' && nombre <= 1 ? 'rep' : unite);
const mouvementReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Bonjour ----------

function entete(reglages, date) {
  const jour = date
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })
    .replace(/ 1 /, ' 1er ');
  const initiale = reglages.prenom
    ? echapper([...reglages.prenom][0].toLocaleUpperCase('fr-FR'))
    : icone(ICONE_PERSONNE, 22);
  return `
    <header class="a-entete a-entre">
      <div class="a-bonjour">
        <span class="a-date">${majuscule(jour)}</span>
        <h1>Salut${reglages.prenom ? ` <span>${echapper(reglages.prenom)}</span>` : ''}</h1>
      </div>
      <a class="rond-profil" href="#reglages" aria-label="Ouvrir le profil et les réglages">${initiale}</a>
    </header>`;
}

// ---------- Objectif du jour (on ne peut pas le toucher) ----------

function carteObjectif({ nom, valeur, unite, avant }) {
  const ecart = avant === null ? 0 : arrondir(valeur - avant);
  const part = avant === null || valeur <= 0 ? 0 : Math.min(1, avant / valeur);
  const tour = 2 * Math.PI * 34;
  return `
    <section class="a-objectif a-entre" aria-label="Objectif du jour : ${nom}, ${formaterNombre(valeur)} ${unites(valeur, unite)}">
      <img class="a-barre" src="./barre.png" alt="" width="480" height="480">
      <p class="a-surtitre">${icone(ICONE_FLAMME, 15, 2.2)}Objectif du jour</p>
      <p class="a-exercice">${nom}</p>
      <div class="a-objectif-bas">
        <div>
          <p class="a-nombre"><span data-compte="${valeur}">${formaterNombre(valeur)}</span><small>${unites(valeur, unite)}</small></p>
          <p class="a-avant">${avant === null ? 'Première fois' : `Dernière fois : <strong>${formaterNombre(avant)} ${unites(avant, unite)}</strong>`}</p>
        </div>
        <div class="a-anneau">
          <svg aria-hidden="true" viewBox="0 0 80 80">
            <circle class="piste" cx="40" cy="40" r="34"/>
            ${part > 0 ? `<circle class="rempli" cx="40" cy="40" r="34" stroke-dasharray="${tour.toFixed(1)}" style="stroke-dashoffset: ${(tour * (1 - part)).toFixed(1)}; --tour: ${tour.toFixed(1)}"/>` : ''}
          </svg>
          ${ecart > 0 ? `<span class="a-badge">+${formaterNombre(ecart)} ${unites(ecart, unite)}</span>` : ''}
        </div>
      </div>
    </section>`;
}

// ---------- La phrase du jour sur la photo ----------

function blocPhrase([debut, fin]) {
  return `
    <section class="a-motivation a-entre" aria-label="Phrase du jour">
      <img src="./athlete.jpg" alt="" width="1024" height="1280">
      <span class="a-voile"></span>
      <blockquote>${debut} <span>${fin}</span></blockquote>
    </section>`;
}

// ---------- La séance (sans la liste des exercices) ----------

function blocSeance({ modele, titre, jour }, duree) {
  const bouton = titre === 'Séance en cours' ? 'Reprendre la séance' : 'Commencer la séance';
  return `
    <section class="a-seance a-entre" aria-label="${titre}">
      <div class="a-seance-haut">
        <h2>${titre}</h2>
        <span class="a-seance-nom">${modele.nom}</span>
      </div>
      <p class="a-infos">
        <span>${icone(ICONE_HALTERE, 15)}${modele.muscles.replaceAll(' · ', ' / ')}</span>
        <span>${icone(ICONE_HORLOGE, 15)}${duree}</span>
        ${jour ? `<span>${icone(ICONE_CALENDRIER, 15)}${majuscule(jour)}</span>` : ''}
      </p>
      <button type="button" class="a-commencer" data-seance="${modele.id}">${LECTURE}${bouton}</button>
    </section>`;
}

// Le gros chiffre monte de 0 à sa valeur en 1,2 s.
function animerCompte(element) {
  if (!element || mouvementReduit()) return () => {};
  const cible = Number(element.dataset.compte);
  const decimales = Number.isInteger(cible) ? 0 : 1;
  const depart = performance.now();
  let image = 0;
  const finir = () => {
    cancelAnimationFrame(image);
    element.textContent = formaterNombre(cible);
  };
  const avancer = (maintenant) => {
    const part = Math.min(1, Math.max(0, (maintenant - depart) / 1200));
    element.textContent = formaterNombre(Number((cible * (1 - (1 - part) ** 3)).toFixed(decimales)));
    if (part < 1) image = requestAnimationFrame(avancer);
    else finir();
  };
  image = requestAnimationFrame(avancer);
  // Sécurité : la bonne valeur s'affiche même si l'animation est interrompue.
  const secours = setTimeout(finir, 1500);
  return () => { clearTimeout(secours); finir(); };
}

// ---------- L'écran ----------

export async function afficherAccueil(ecran, parametre, estActuel) {
  const [reglages, seances, pesees, enCours] = await Promise.all([
    lireReglages(), listerSeances(), listerPesees(), lireSeanceEnCours(),
  ]);
  if (!estActuel()) return null;

  const maintenant = new Date();
  const aAfficher = seanceAAfficher(maintenant, seances, enCours);
  const { modele } = aAfficher;

  ecran.innerHTML = `
    <div class="accueil">
      ${entete(reglages, maintenant)}
      <p class="message" role="alert"></p>
      <div class="a-place-pesee"></div>
      ${carteObjectif(objectifDuJour(modele, seances, reglages))}
      ${blocPhrase(PHRASES[indexPhrase(maintenant, PHRASES.length)])}
      ${blocSeance(aAfficher, dureeEstimee(modele, seances))}
    </div>`;

  const racine = ecran.firstElementChild;
  installerPesee(racine.querySelector('.a-place-pesee'), { seances, pesees, reglages });
  const arreterCompte = animerCompte(racine.querySelector('[data-compte]'));

  racine.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-seance]');
    if (!bouton) return;
    demarrerSeance(bouton.dataset.seance).catch((erreur) => {
      console.error(erreur);
      racine.querySelector('.message').textContent = 'Impossible d’accéder à l’enregistrement du téléphone.';
    });
  });

  // L'iPhone garde l'appli ouverte : au changement de jour, on redessine.
  const jourAffiche = dateLocale(maintenant);
  const auRetour = () => {
    if (document.visibilityState === 'visible' && dateLocale(new Date()) !== jourAffiche) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };
  document.addEventListener('visibilitychange', auRetour);
  return () => {
    arreterCompte();
    document.removeEventListener('visibilitychange', auRetour);
  };
}
