import { PROGRAMME, REPOS, formaterDuree, seanceDuJourOuSuivante } from './programme.js';
import { MATERIELS, icone } from './icones.js';
import { lireSeanceEnCours } from './base-de-donnees.js';
import { demarrerSeance } from './demarrer-seance.js';

// La séance choisie reste en mémoire quand on change d'onglet.
let seanceChoisie = null;

function ligneExercice(exercice) {
  const materiel = MATERIELS[exercice.materiel];
  return `
    <li class="exercice">
      <div class="tuile">${icone(materiel.trace, 26, 1.8, materiel.nom)}</div>
      <div class="exercice-texte">
        <span class="exercice-nom">${exercice.nom}</span>
        <span class="exercice-detail"><strong>${exercice.series} × ${exercice.reps}</strong> · repos ${formaterDuree(REPOS[exercice.reps])}</span>
      </div>
    </li>`;
}

function bouton(seance) {
  const choisi = seance.id === seanceChoisie;
  return `
    <button type="button" role="tab" aria-selected="${choisi}" data-seance="${seance.id}" style="--couleur: ${seance.couleur}">
      <span class="jour">${seance.jourCourt}</span>
      <span class="nom">${seance.nomCourt}</span>
    </button>`;
}

export function afficherProgramme(ecran) {
  seanceChoisie ??= seanceDuJourOuSuivante().id;
  const seance = PROGRAMME.find((s) => s.id === seanceChoisie);

  ecran.innerHTML = `
    <header class="entete">
      <span class="surtitre">${PROGRAMME.length} séances par semaine</span>
      <h1 class="titre">Programme</h1>
    </header>

    <div class="choix-seance" role="tablist" aria-label="Choisir la séance">
      ${PROGRAMME.map(bouton).join('')}
    </div>

    <section class="bandeau" style="--couleur: ${seance.couleur}">
      <div class="bandeau-gauche">
        <span class="bandeau-titre">${seance.nom}</span>
        <span class="bandeau-muscles">${seance.muscles}</span>
      </div>
      <span class="bandeau-droite">${seance.jourLong}<br>${seance.exercices.length} exercices</span>
    </section>

    <ol class="liste-exercices" style="--couleur: ${seance.couleur}; --teinte: ${seance.teinte}">
      ${seance.exercices.map(ligneExercice).join('')}
    </ol>

    <button type="button" class="bouton-lancer" style="--couleur: ${seance.couleur}">Lancer ${seance.nom}</button>
    <p class="message" role="status"></p>`;

  ecran.querySelectorAll('[data-seance]').forEach((element) => {
    element.addEventListener('click', () => {
      seanceChoisie = element.dataset.seance;
      afficherProgramme(ecran);
    });
  });

  const lancer = ecran.querySelector('.bouton-lancer');
  const message = ecran.querySelector('.message');
  const signaler = (erreur) => {
    console.error(erreur);
    message.textContent = 'Impossible d’accéder à l’enregistrement du téléphone.';
  };

  lancer.addEventListener('click', () => demarrerSeance(seance.id).catch(signaler));

  // Si cette séance est déjà commencée, le bouton propose de la reprendre.
  lireSeanceEnCours()
    .then((enCours) => {
      if (enCours?.type === seance.id) lancer.textContent = `Reprendre ${seance.nom}`;
    })
    .catch(signaler);
}
