// L'ÉCRAN D'OUVERTURE : le logo Focus animé, puis l'appli.
// Il est écrit dans index.html pour apparaître tout de suite.
import { lireReglages } from './reglages.js';

const DUREE = 2000; // temps d'affichage du logo, en millisecondes
const DUREE_SANS_ANIMATION = 800;
const DUREE_SORTIE = 500;

export function lancer(demarrer) {
  const ecran = document.getElementById('lancement');
  if (!ecran) {
    demarrer();
    return;
  }

  // "développé par …" utilise le prénom des Réglages : il n'est pas écrit
  // dans le code, qui est public. Sans prénom, la ligne reste vide.
  lireReglages()
    .then(({ prenom }) => {
      if (!prenom) return;
      const auteur = ecran.querySelector('.l-auteur');
      auteur.textContent = `développé par ${prenom}`;
      auteur.classList.add('visible');
    })
    .catch((erreur) => console.error(erreur));

  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(async () => {
    try {
      await demarrer();
    } finally {
      // Le logo s'efface pendant que l'appli apparaît derrière.
      ecran.classList.add('sort');
      setTimeout(() => ecran.remove(), DUREE_SORTIE);
    }
  }, calme ? DUREE_SANS_ANIMATION : DUREE);
}
