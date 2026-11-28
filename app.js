// Point de départ de l'appli : le menu et le changement d'écran.
import { ICONES_MENU, icone } from './icones.js';
import { afficherAccueil } from './ecran-accueil.js';
import { afficherReglages } from './ecran-reglages.js';
import { afficherProgramme } from './ecran-programme.js';
import { afficherSeance } from './ecran-seance.js';
import { afficherFin } from './ecran-fin.js';
import { lireSeanceEnCours } from './base-de-donnees.js';
import { fermerFeuille } from './feuille.js';
import { surveillerHauteur } from './hauteur.js';
import { sensDuPassage, passerA } from './navigation.js';
import { lancer } from './lancement.js';
import { afficherHistorique } from './ecran-historique.js';

surveillerHauteur();

// Provisoire : écran affiché tant que la vraie page n'est pas construite.
function ecranEnAttente(titre, etape) {
  return (ecran) => {
    ecran.innerHTML = `
      <header class="entete">
        <h1 class="titre">${titre}</h1>
      </header>
      <p class="carte-attente">Cet écran arrive à l’étape ${etape}.</p>`;
  };
}

// Les 4 écrans du menu.
const ONGLETS = {
  accueil: { nom: 'Accueil', afficher: afficherAccueil },
  programme: { nom: 'Séances', afficher: afficherProgramme },
  historique: { nom: 'Historique', afficher: afficherHistorique },
  progres: { nom: 'Progrès', afficher: ecranEnAttente('Progrès', 6) },
};

// Les écrans en plein écran, sans menu.
const PLEIN_ECRAN = {
  reglages: { nom: 'Réglages', afficher: afficherReglages },
  seance: { nom: 'Séance', afficher: afficherSeance },
  fin: { nom: 'Fin de séance', afficher: afficherFin },
};

// Le menu n'est créé qu'une fois ; ensuite on change seulement l'onglet actif.
function afficherMenu(actif) {
  const menu = document.getElementById('menu');
  if (!menu.firstElementChild) {
    menu.innerHTML = Object.entries(ONGLETS)
      .map(([cle, { nom }]) => `<a class="onglet" href="#${cle}" data-onglet="${cle}">${icone(ICONES_MENU[cle], 22)}<span>${nom}</span></a>`)
      .join('');
  }
  menu.querySelectorAll('[data-onglet]').forEach((lien) => {
    if (lien.dataset.onglet === actif) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  });
}

let nettoyage = null; // ce qu'il faut arrêter en quittant l'écran affiché
let tour = 0; // numéro de l'affichage demandé
let cleAffichee = null;

// L'adresse se termine par #programme, #seance, #fin=123… selon l'écran.
async function afficherEcran() {
  tour += 1;
  const monTour = tour;
  const estActuel = () => monTour === tour;

  fermerFeuille();
  nettoyage?.();
  nettoyage = null;

  const [demande, parametre] = location.hash.slice(1).split('=');
  const pleinEcran = Object.hasOwn(PLEIN_ECRAN, demande);
  const cle = pleinEcran || Object.hasOwn(ONGLETS, demande) ? demande : 'accueil';
  const page = pleinEcran ? PLEIN_ECRAN[cle] : ONGLETS[cle];

  // Pas d'animation à l'ouverture, ni quand on redessine le même écran.
  const sens = cleAffichee && cleAffichee !== cle ? sensDuPassage(cleAffichee, cle) : null;
  cleAffichee = cle;

  await passerA(sens, async (classeEntree) => {
    if (!estActuel()) return;
    // Un élément tout neuf à chaque fois : aucun ancien réglage ne reste.
    const ancien = document.getElementById('ecran');
    const ecran = ancien.cloneNode(false);
    ecran.className = classeEntree ?? '';
    ancien.replaceWith(ecran);

    // Le flou sous l'heure n'apparaît que lorsqu'on fait défiler.
    const voileHaut = document.querySelector('.barre-haut');
    voileHaut.classList.remove('visible');
    ecran.addEventListener('scroll', () => {
      voileHaut.classList.toggle('visible', ecran.scrollTop > 6);
    }, { passive: true });

    document.getElementById('app').classList.toggle('plein-ecran', pleinEcran);
    if (!pleinEcran) afficherMenu(cle);
    document.title = `Focus · ${page.nom}`;

    try {
      const aArreter = await page.afficher(ecran, parametre, estActuel);
      if (typeof aArreter !== 'function') return;
      if (estActuel()) nettoyage = aArreter;
      else aArreter();
    } catch (erreur) {
      console.error(erreur);
      if (estActuel()) {
        ecran.insertAdjacentHTML('beforeend', '<p class="message" role="alert">Un problème est survenu. Ferme complètement l’appli puis rouvre-la.</p>');
      }
    }
  });
}

// Si l'iPhone a fermé l'appli en pleine séance, on y retourne directement.
async function demarrer() {
  if (['', '#accueil'].includes(location.hash)) {
    try {
      const enCours = await lireSeanceEnCours();
      if (enCours && !enCours.pausee) history.replaceState(null, '', '#seance');
    } catch (erreur) {
      console.error(erreur);
    }
  }
  window.addEventListener('hashchange', afficherEcran);
  afficherEcran();
}

// Le logo s'affiche d'abord, puis l'appli démarre.
lancer(demarrer);

// Demande au téléphone de ne pas effacer les données pour faire de la place.
navigator.storage?.persist?.().catch(() => {});

// Le "service worker" garde une copie de l'appli pour marcher sans réseau.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .catch((erreur) => console.error('Mode hors ligne indisponible :', erreur));
}
