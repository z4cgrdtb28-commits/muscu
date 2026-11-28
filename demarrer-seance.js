// Lancer ou reprendre une séance (depuis le Programme ou l'Accueil).
import { PROGRAMME } from './programme.js';
import { lireSeanceEnCours, enregistrerSeanceEnCours, listerSeances } from './base-de-donnees.js';
import { creerSeance } from './seance.js';
import { lireReglages } from './reglages.js';
import { demander } from './feuille.js';

let occupe = false; // évite de lancer deux fois sur un double appui

export async function demarrerSeance(type) {
  if (occupe) return;
  occupe = true;
  try {
    const enCours = await lireSeanceEnCours();
    if (!enCours) {
      const seance = creerSeance(type, await listerSeances(), new Date(), await lireReglages());
      await enregistrerSeanceEnCours(seance);
    } else if (enCours.type !== type) {
      const nom = PROGRAMME.find((s) => s.id === enCours.type).nom;
      const reponse = await demander({
        titre: `${nom} est en cours`,
        texte: 'Termine-la ou abandonne-la (avec la croix) avant d’en lancer une autre.',
        choix: [
          { libelle: `Reprendre ${nom}`, valeur: 'reprendre', genre: 'principal' },
          { libelle: 'Annuler', valeur: null, genre: 'lien' },
        ],
      });
      if (reponse !== 'reprendre') return;
    }
    location.hash = 'seance';
  } finally {
    occupe = false;
  }
}
