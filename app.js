// Point de départ de l'appli : le menu et le changement d'écran.
import { ICONES_MENU, icone } from './icones.js';
import { afficherProgramme } from './ecran-programme.js';

// Provisoire : écran affiché tant que la vraie page n'est pas construite.
function ecranEnAttente(titre, etape) {
  return (ecran) => {
    ecran.innerHTML = `
      <header class="entete">
        <span class="surtitre">Version de l’étape 1</span>
        <h1 class="titre">${titre}</h1>
      </header>
      <p class="carte-attente">Cet écran arrive à l’étape ${etape}.</p>`;
  };
}

const ECRANS = {
  accueil: { nom: 'Accueil', afficher: ecranEnAttente('Accueil', 4) },
  programme: { nom: 'Programme', afficher: afficherProgramme },
  historique: { nom: 'Historique', afficher: ecranEnAttente('Historique', 5) },
  progres: { nom: 'Progrès', afficher: ecranEnAttente('Progrès', 6) },
};

function afficherMenu(actif) {
  document.getElementById('menu').innerHTML = Object.entries(ECRANS)
    .map(([cle, { nom }]) => {
      const estActif = cle === actif;
      const attributs = estActif ? 'aria-current="page"' : `aria-label="${nom}"`;
      return `<a class="onglet" href="#${cle}" ${attributs}>${icone(ICONES_MENU[cle], estActif ? 20 : 22)}${estActif ? nom : ''}</a>`;
    })
    .join('');
}

// L'adresse se termine par #programme, #historique… selon l'écran.
function afficherEcran() {
  const demande = location.hash.slice(1);
  const cle = Object.hasOwn(ECRANS, demande) ? demande : 'accueil';
  const ecran = document.getElementById('ecran');
  ECRANS[cle].afficher(ecran);
  ecran.scrollTop = 0;
  afficherMenu(cle);
  document.title = `Muscu · ${ECRANS[cle].nom}`;
}

window.addEventListener('hashchange', afficherEcran);
afficherEcran();

// Le "service worker" garde une copie de l'appli pour marcher sans réseau.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .catch((erreur) => console.error('Mode hors ligne indisponible :', erreur));
}
