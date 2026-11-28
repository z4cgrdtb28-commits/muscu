// Point de départ de l'appli : le menu et le changement d'écran.
import { PROGRAMME, seanceDuJourOuSuivante } from './programme.js';
import { ICONES_MENU, ICONE_PERSONNE, icone } from './icones.js';
import { afficherReglages } from './ecran-reglages.js';
import { lireReglages } from './reglages.js';
import { formaterDateLongue, echapper } from './formats.js';
import { afficherProgramme } from './ecran-programme.js';
import { afficherSeance } from './ecran-seance.js';
import { afficherFin } from './ecran-fin.js';
import { lireSeanceEnCours } from './base-de-donnees.js';
import { demarrerSeance } from './demarrer-seance.js';
import { fermerFeuille } from './feuille.js';

const VERSION_AFFICHEE = 'Version de l’étape 3';

// Provisoire : écran affiché tant que la vraie page n'est pas construite.
function ecranEnAttente(titre, etape) {
  return (ecran) => {
    ecran.innerHTML = `
      <header class="entete">
        <span class="surtitre">${VERSION_AFFICHEE}</span>
        <h1 class="titre">${titre}</h1>
      </header>
      <p class="carte-attente">Cet écran arrive à l’étape ${etape}.</p>`;
  };
}

// L'accueil provisoire : le haut de la maquette (avec le rond qui ouvre les
// Réglages), et le bouton pour reprendre une séance.
async function afficherAccueil(ecran, parametre, estActuel) {
  const [enCours, reglages] = await Promise.all([lireSeanceEnCours(), lireReglages()]);
  if (!estActuel()) return;

  const date = formaterDateLongue(new Date());
  const initiale = reglages.prenom
    ? echapper([...reglages.prenom][0].toLocaleUpperCase('fr-FR'))
    : icone(ICONE_PERSONNE, 22);

  ecran.innerHTML = `
    <header class="entete-accueil">
      <a class="rond-profil" href="#reglages" aria-label="Ouvrir les réglages" style="--couleur: ${seanceDuJourOuSuivante().couleur}">${initiale}</a>
      <div>
        <span class="salut">${reglages.prenom ? `Salut ${echapper(reglages.prenom)}` : 'Salut'}</span>
        <span class="date">${date.charAt(0).toUpperCase()}${date.slice(1)}</span>
      </div>
    </header>
    <p class="carte-attente">${VERSION_AFFICHEE}. Le reste de l’Accueil arrive à l’étape 4.<br>Touche le rond en haut pour ouvrir les Réglages.</p>`;

  if (!enCours) return;
  const modele = PROGRAMME.find((s) => s.id === enCours.type);
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'bouton-lancer';
  bouton.style.setProperty('--couleur', modele.couleur);
  bouton.textContent = `Reprendre ${modele.nom}`;
  bouton.addEventListener('click', () => demarrerSeance(modele.id));
  ecran.append(bouton);
}

// Les 4 écrans du menu.
const ONGLETS = {
  accueil: { nom: 'Accueil', afficher: afficherAccueil },
  programme: { nom: 'Programme', afficher: afficherProgramme },
  historique: { nom: 'Historique', afficher: ecranEnAttente('Historique', 5) },
  progres: { nom: 'Progrès', afficher: ecranEnAttente('Progrès', 6) },
};

// Les écrans en plein écran, sans menu.
const PLEIN_ECRAN = {
  reglages: { nom: 'Réglages', afficher: afficherReglages },
  seance: { nom: 'Séance', afficher: afficherSeance },
  fin: { nom: 'Fin de séance', afficher: afficherFin },
};

function afficherMenu(actif) {
  document.getElementById('menu').innerHTML = Object.entries(ONGLETS)
    .map(([cle, { nom }]) => {
      const estActif = cle === actif;
      const attributs = estActif ? 'aria-current="page"' : `aria-label="${nom}"`;
      return `<a class="onglet" href="#${cle}" ${attributs}>${icone(ICONES_MENU[cle], estActif ? 20 : 22)}${estActif ? nom : ''}</a>`;
    })
    .join('');
}

let nettoyage = null; // ce qu'il faut arrêter en quittant l'écran affiché
let tour = 0; // numéro de l'affichage demandé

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

  // Un élément tout neuf à chaque fois : aucun ancien réglage ne reste.
  const ancien = document.getElementById('ecran');
  const ecran = ancien.cloneNode(false);
  ancien.replaceWith(ecran);

  document.getElementById('app').classList.toggle('plein-ecran', pleinEcran);
  if (!pleinEcran) afficherMenu(cle);
  document.title = `Muscu · ${page.nom}`;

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

demarrer();

// Demande au téléphone de ne pas effacer les données pour faire de la place.
navigator.storage?.persist?.().catch(() => {});

// Le "service worker" garde une copie de l'appli pour marcher sans réseau.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .catch((erreur) => console.error('Mode hors ligne indisponible :', erreur));
}
