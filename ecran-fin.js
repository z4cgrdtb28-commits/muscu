// L'ÉCRAN "FIN DE SÉANCE". Tout est calculé à partir des séances enregistrées.
import { PROGRAMME, prochaineSeance, trouverExercice } from './programme.js';
import { recordsBattus } from './records.js';
import { icone } from './icones.js';
import { listerSeances, listerPesees, enregistrerReglages } from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { creerFichierSauvegarde, partagerOuTelecharger } from './sauvegarde.js';
import { dernierPassage, comparer } from './progression.js';
import {
  formaterDureeSeance, formaterDateLongue, formaterNombre, arrondir, echapper, dateLocale,
} from './formats.js';

const TROPHEE = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3';

function blocRecords(records) {
  if (records.length === 0) return '';
  return `
    <section class="fin-records">
      <h2>${records.length > 1 ? 'NOUVEAUX RECORDS' : 'NOUVEAU RECORD'}</h2>
      ${records.map((r) => `
        <div>
          ${icone(TROPHEE, 32, 2)}
          <p><strong>${echapper(r.nom)} : ${formaterNombre(r.poids)} kg</strong><span>+${formaterNombre(arrondir(r.poids - r.ancien))} kg par rapport à ton ancien record</span></p>
        </div>`).join('')}
    </section>`;
}

export async function afficherFin(ecran, id, estActuel) {
  const [historique, pesees, reglages] = await Promise.all([listerSeances(), listerPesees(), lireReglages()]);
  if (!estActuel()) return null;
  const seance = historique.find((s) => s.id === id);
  if (!seance) {
    location.replace('#accueil');
    return null;
  }

  const modele = PROGRAMME.find((s) => s.id === seance.type);
  const exercices = [...new Set(seance.series.map((serie) => serie.exercice))];
  const suivante = prochaineSeance(new Date());
  const chiffres = [
    [formaterDureeSeance(seance.fin - seance.debut), 'Durée'],
    [exercices.length, exercices.length > 1 ? 'Exercices' : 'Exercice'],
    [seance.series.length, seance.series.length > 1 ? 'Séries' : 'Série'],
  ];

  const lignes = exercices.map((nom) => {
    const series = seance.series.filter((serie) => serie.exercice === nom);
    const ecart = comparer(series, dernierPassage(historique, nom, seance.debut), trouverExercice(nom).assistance);
    return `<li><span>${echapper(nom)}</span><span class="ecart ${ecart.sens}">${ecart.texte}</span></li>`;
  });

  ecran.innerHTML = `
    <div class="fin">
      <header class="fin-entete">
        ${icone('M20 6L9 17l-5-5', 44, 2.2)}
        <h1>Séance terminée</h1>
        <p>${modele.nom} · ${formaterDateLongue(new Date(seance.debut))}</p>
      </header>

      <div class="fin-corps">
        <section class="resume" aria-label="Résumé">
          ${chiffres.map(([valeur, nom]) => `<div><strong>${valeur}</strong><span>${nom}</span></div>`).join('')}
        </section>

        ${blocRecords(recordsBattus(seance, historique))}

        ${seance.legere ? '<p class="fin-legere">Semaine légère : on récupère, rien à comparer.</p>' : `
        <section class="comparaison">
          <h2>PAR RAPPORT À LA DERNIÈRE FOIS</h2>
          <ul>${lignes.join('')}</ul>
        </section>`}

        <div class="fin-bas">
          <button type="button" class="fin-sauvegarder">Sauvegarder mes données</button>
          <p class="fin-etat" role="status">Range le fichier dans iCloud Drive : tu pourras tout restaurer.</p>
          <p>Prochaine séance : <strong style="color: var(--accent)">${suivante.quand} · ${suivante.seance.nom}</strong></p>
          <a class="bouton-suivant" href="#accueil">Retour à l’accueil</a>
        </div>
      </div>
    </div>`;

  const bouton = ecran.querySelector('.fin-sauvegarder');
  const etat = ecran.querySelector('.fin-etat');

  async function sauvegarder() {
    const maintenant = new Date();
    // Fabriqué tout de suite : l'iPhone n'ouvre le menu de partage que juste après l'appui.
    const fichier = creerFichierSauvegarde({ seances: historique, pesees, reglages }, maintenant);
    if (await partagerOuTelecharger(fichier) === 'annule') {
      etat.textContent = 'Sauvegarde annulée. Touche le bouton pour réessayer.';
      return;
    }
    reglages.derniereSauvegarde = dateLocale(maintenant);
    await enregistrerReglages(reglages);
    etat.textContent = 'Sauvegarde créée. Vérifie qu’elle est bien rangée dans Fichiers.';
  }

  bouton.addEventListener('click', () => {
    sauvegarder().catch((erreur) => {
      console.error(erreur);
      etat.textContent = 'La sauvegarde n’a pas marché. Réessaie.';
    });
  });
  return null;
}
