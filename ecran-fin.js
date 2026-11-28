// L'ÉCRAN "FIN DE SÉANCE". Tout est calculé à partir des séances enregistrées.
import { PROGRAMME, prochaineSeance } from './programme.js';
import { icone } from './icones.js';
import { listerSeances } from './base-de-donnees.js';
import { dernierPassage, comparer } from './progression.js';
import { formaterDureeSeance, formaterDateLongue, echapper } from './formats.js';

export async function afficherFin(ecran, id, estActuel) {
  const historique = await listerSeances();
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
    const ecart = comparer(series, dernierPassage(historique, nom, seance.debut));
    return `<li><span>${echapper(nom)}</span><span class="ecart ${ecart.sens}">${ecart.texte}</span></li>`;
  });

  ecran.innerHTML = `
    <div class="fin" style="--couleur: ${modele.couleur}; --teinte: ${modele.teinte}">
      <header class="fin-entete">
        ${icone('M20 6L9 17l-5-5', 44, 2.2)}
        <h1>Séance terminée</h1>
        <p>${modele.nom} · ${formaterDateLongue(new Date(seance.debut))}</p>
      </header>

      <div class="fin-corps">
        <section class="resume" aria-label="Résumé">
          ${chiffres.map(([valeur, nom]) => `<div><strong>${valeur}</strong><span>${nom}</span></div>`).join('')}
        </section>

        <section class="comparaison">
          <h2>PAR RAPPORT À LA DERNIÈRE FOIS</h2>
          <ul>${lignes.join('')}</ul>
        </section>

        <div class="fin-bas">
          <p>Prochaine séance : <strong style="color: ${suivante.seance.couleur}">${suivante.quand} · ${suivante.seance.nom}</strong></p>
          <a class="bouton-suivant" href="#accueil">Retour à l’accueil</a>
        </div>
      </div>
    </div>`;
  return null;
}
