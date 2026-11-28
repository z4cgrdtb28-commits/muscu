// L'ÉCRAN D'ACCUEIL (maquette Main). Tout est calculé à partir de tes données.
import { ICONE_PERSONNE, icone } from './icones.js';
import { listerSeances, listerPesees, lireSeanceEnCours } from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { demarrerSeance } from './demarrer-seance.js';
import {
  indexPhrase, seanceAAfficher, dureeEstimee, bilanDuMois, objectifDuJour, resumePoids,
} from './calculs-accueil.js';
import { PHRASES } from './phrases.js';
import { formaterDateLongue, dateLocale, echapper } from './formats.js';

const ICONE_CALENDRIER = 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4';
const ICONE_CIBLE = 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0';
const ICONE_BALANCE = 'M4 20h16l-2-12H6zM9 8a3 3 0 0 1 6 0';
const ICONE_HALTERE = 'M8 12h12M5 8v8M8 9v6M19 8v8M16 9v6';
const ICONE_FLECHE = 'M7 17L17 7M9 7h8v8';

// Grands dessins de la carte "Séance du jour".
const DESSIN = 'viewBox="0 0 88 70" fill="none" stroke="#0F1015" stroke-opacity="0.85" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const DESSIN_POUSSER = `<svg class="dessin pousser" width="196" height="156" ${DESSIN}><path d="M14 50h60" stroke-width="3.5"/><path d="M22 50v14M66 50v14"/><path d="M13 44a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/><path d="M23 46h34"/><path d="M57 46l12 4l6 14"/><path d="M34 46l-3-13l3-13"/><path d="M6 20h76"/><path d="M12 12v16M18 14v12M76 12v16M70 14v12" stroke-width="3"/></svg>`;
const DESSIN_TIRER = `<svg class="dessin tirer" width="190" height="156" ${DESSIN}><path d="M10 8H78" stroke-width="3.5"/><path d="M14 8V2M74 8V2"/><path d="M34 8l6 15M54 8l-6 15"/><path d="M39 22a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/><path d="M44 27V48"/><path d="M44 48l-5 16M44 48l5 16"/></svg>`;

function entete(reglages, date) {
  const texte = formaterDateLongue(date);
  const initiale = reglages.prenom
    ? echapper([...reglages.prenom][0].toLocaleUpperCase('fr-FR'))
    : icone(ICONE_PERSONNE, 22);
  return `
    <header class="entete-accueil">
      <a class="rond-profil" href="#reglages" aria-label="Ouvrir les réglages">${initiale}</a>
      <div>
        <span class="salut">${reglages.prenom ? `Salut ${echapper(reglages.prenom)}` : 'Salut'}</span>
        <span class="date">${texte.charAt(0).toUpperCase()}${texte.slice(1)}</span>
      </div>
      <a class="bouton-programme" href="#programme" aria-label="Voir le programme">${icone(ICONE_CALENDRIER, 20)}</a>
    </header>`;
}

function cartePhrase(index) {
  const [phrase, dessin] = PHRASES[index];
  return `
    <button type="button" class="carte-phrase" aria-label="Phrase du jour : ${phrase} Touche pour voir la suivante">
      <span class="phrase-texte">
        <span class="phrase-titre">
          <span>PHRASE DU JOUR</span>
          <span class="points">${PHRASES.map((_, i) => `<span class="${i === index ? 'actif' : ''}"></span>`).join('')}</span>
        </span>
        <span class="phrase">${phrase}</span>
      </span>
      <svg aria-hidden="true" width="92" height="64" viewBox="0 0 160 104" fill="none" stroke="#7AA2F7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${dessin}"/></svg>
    </button>`;
}

function carteSeance({ modele, etiquette }, duree) {
  return `
    <button type="button" class="carte-seance" data-seance="${modele.id}" aria-label="${etiquette} : ${modele.nom}">
      ${modele.id.startsWith('P') ? DESSIN_POUSSER : DESSIN_TIRER}
      <span class="seance-haut">
        <span class="seance-etiquette">${etiquette}</span>
        <span class="seance-titre">${modele.nom}</span>
      </span>
      <span class="seance-bas">
        <span>${modele.muscles}<br>${modele.exercices.length} exercices · ${duree}</span>
        <span class="seance-fleche" aria-hidden="true">${icone(ICONE_FLECHE, 22, 2.4)}</span>
      </span>
    </button>`;
}

function carteMois({ titre, faites, prevues, barres }) {
  const tour = 157; // longueur du cercle
  const rempli = Math.round(Math.min(1, prevues ? faites / prevues : 0) * tour);
  const barre = ({ faites: n, etat }) => {
    const hauteur = Math.max(10, Math.min(44, n * 11)); // 4 séances = barre pleine
    // Une semaine passée sans aucune séance reste grise.
    const vide = etat === 'passee' && n === 0 ? ' vide' : '';
    return `<span class="${etat}${vide}" style="height: ${etat === 'future' ? 10 : hauteur}px"></span>`;
  };
  return `
    <a class="carte-mois" href="#historique" aria-label="${titre} : ${faites} sur ${prevues}">
      <span class="anneau">
        <svg aria-hidden="true" width="60" height="60" viewBox="0 0 60 60" fill="none">
          <circle cx="30" cy="30" r="25" stroke="#2A2B33" stroke-width="6"/>
          ${rempli > 0 ? `<circle cx="30" cy="30" r="25" stroke="#EDEEF2" stroke-width="6" stroke-linecap="round" stroke-dasharray="${rempli} ${tour}" transform="rotate(-90 30 30)"/>` : ''}
        </svg>
        ${icone(ICONE_HALTERE, 22)}
      </span>
      <span class="mois-texte">
        <span class="discret">${titre}</span>
        <span class="grand-nombre">${faites} <small>/ ${prevues}</small></span>
      </span>
      <span class="barres" aria-hidden="true">${barres.map(barre).join('')}</span>
    </a>`;
}

function carteObjectif(modele, objectif) {
  return `
    <button type="button" class="petite-carte carte-objectif" data-seance="${modele.id}" aria-label="Objectif du jour : ${objectif.valeur} ${objectif.complement}">
      <span class="petite-titre"><span class="discret">Objectif du jour</span><span class="couleur-seance">${icone(ICONE_CIBLE, 18)}</span></span>
      <span class="pastille-derniere">${objectif.derniere}</span>
      <span class="petite-bas">
        <span class="grand">${objectif.valeur}</span>
        <span class="petit">${objectif.complement}</span>
      </span>
    </button>`;
}

// La petite courbe des dernières pesées.
function courbePoids(valeurs) {
  if (valeurs.length < 2) {
    return '<svg aria-hidden="true" width="100%" height="28" viewBox="0 0 120 28" preserveAspectRatio="none" fill="none"><path d="M2 14H118" stroke="#8D91A0" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 7"/></svg>';
  }
  const min = Math.min(...valeurs);
  const ecart = Math.max(...valeurs) - min;
  const points = valeurs.map((v, i) => {
    const x = 2 + (i * 116) / (valeurs.length - 1);
    const y = ecart ? 22 - ((v - min) / ecart) * 16 : 14;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `<svg aria-hidden="true" width="100%" height="28" viewBox="0 0 120 28" preserveAspectRatio="none" fill="none"><path d="${points.join(' ')}" stroke="#EDEEF2" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function cartePoidsDuCorps({ valeur, texte, courbe }) {
  return `
    <a class="petite-carte" href="#progres">
      <span class="petite-titre"><span class="discret">Poids du corps</span>${icone(ICONE_BALANCE, 18)}</span>
      ${courbePoids(courbe)}
      <span class="petite-bas">
        <span class="grand">${valeur}</span>
        <span class="petit">${texte}</span>
      </span>
    </a>`;
}

export async function afficherAccueil(ecran, parametre, estActuel) {
  const [reglages, seances, pesees, enCours] = await Promise.all([
    lireReglages(), listerSeances(), listerPesees(), lireSeanceEnCours(),
  ]);
  if (!estActuel()) return null;

  const maintenant = new Date();
  const aAfficher = seanceAAfficher(maintenant, seances, enCours);
  const { modele } = aAfficher;
  let phrase = indexPhrase(maintenant, PHRASES.length);

  // La couleur (rond, objectif, semaine en cours) est celle de la séance montrée.
  ecran.innerHTML = `
    <div class="accueil" style="--couleur: ${modele.couleur}; --teinte: ${modele.teinte}">
      ${entete(reglages, maintenant)}
      <p class="message" role="alert"></p>
      <div class="place-phrase">${cartePhrase(phrase)}</div>
      ${carteSeance(aAfficher, dureeEstimee(modele, seances))}
      ${carteMois(bilanDuMois(maintenant, seances))}
      <div class="deux-cartes">
        ${carteObjectif(modele, objectifDuJour(modele, seances, reglages))}
        ${cartePoidsDuCorps(resumePoids(pesees))}
      </div>
    </div>`;

  const racine = ecran.firstElementChild;
  racine.addEventListener('click', (evenement) => {
    // Toucher la phrase montre la suivante (elle revient à celle du jour ensuite).
    if (evenement.target.closest('.carte-phrase')) {
      phrase = (phrase + 1) % PHRASES.length;
      racine.querySelector('.place-phrase').innerHTML = cartePhrase(phrase);
      return;
    }
    const bouton = evenement.target.closest('[data-seance]');
    if (bouton) {
      demarrerSeance(bouton.dataset.seance).catch((erreur) => {
        console.error(erreur);
        racine.querySelector('.message').textContent = 'Impossible d’accéder à l’enregistrement du téléphone.';
      });
    }
  });

  // L'iPhone garde l'appli ouverte : au changement de jour, on redessine.
  const jourAffiche = dateLocale(maintenant);
  const auRetour = () => {
    if (document.visibilityState === 'visible' && dateLocale(new Date()) !== jourAffiche) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };
  document.addEventListener('visibilitychange', auRetour);
  return () => document.removeEventListener('visibilitychange', auRetour);
}
