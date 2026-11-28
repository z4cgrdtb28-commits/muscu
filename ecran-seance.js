// L'ÉCRAN "SÉANCE EN COURS".
import { PROGRAMME, PALIERS, REPOS, formaterDuree } from './programme.js';
import { MATERIELS, ILLUSTRATIONS, icone } from './icones.js';
import {
  enregistrerSeanceEnCours, lireSeanceEnCours, supprimerSeanceEnCours, terminerSeance, listerSeances,
} from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { maximums, recordEnCours } from './records.js';
import { choixDeRemplacement, seriesRestantes, remplacer } from './remplacement.js';
import { nombreValidees, nombreRestantes, versSeanceTerminee } from './seance.js';
import { formaterNombre, lireNombre, arrondir } from './formats.js';
import { demander } from './feuille.js';

const COCHE = 'M20 6L9 17l-5-5';
const CROIX = 'M6 6l12 12M18 6L6 18';
const ECHANGE = 'M4 7h13l-3-3M20 17H7l3 3';
const TROPHEE = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3';

export async function afficherSeance(ecran, parametre, estActuel) {
  const seance = await lireSeanceEnCours();
  if (!estActuel()) return null;
  if (!seance) {
    location.replace('#programme');
    return null;
  }

  const [historique, reglages] = await Promise.all([listerSeances(), lireReglages()]);
  if (!estActuel()) return null;
  const records = maximums(historique); // les records à battre
  const modele = PROGRAMME.find((s) => s.id === seance.type);
  let finie = false; // après la fin ou l'abandon, on n'enregistre plus rien

  ecran.innerHTML = `<div class="seance"></div>`;
  const racine = ecran.firstElementChild;

  const exerciceAffiche = () => seance.exercices[seance.index];
  // (Une séance commencée avec l'ancienne version n'a pas de palier noté.)
  const palierDe = (exercice) => exercice.palier ?? PALIERS[exercice.materiel];
  const trouver = (selecteur) => racine.querySelector(selecteur);

  async function sauver() {
    if (finie) return;
    try {
      await enregistrerSeanceEnCours(seance);
    } catch (erreur) {
      console.error(erreur);
      const alerte = trouver('.alerte');
      if (alerte) alerte.textContent = 'Attention : l’enregistrement sur le téléphone a échoué.';
    }
  }

  // ---------- Dessin de l'écran (à chaque changement d'exercice) ----------

  function dessiner() {
    const exercice = exerciceAffiche();
    const total = seance.exercices.length;
    const dernier = seance.index === total - 1;
    const palier = formaterNombre(palierDe(exercice));
    const materiel = MATERIELS[exercice.materiel];

    racine.innerHTML = `
      <header class="seance-entete">
        <div class="seance-ligne">
          <button type="button" class="bouton-quitter" data-action="quitter" aria-label="Quitter la séance">${icone(CROIX, 22, 2.4)}</button>
          <span class="seance-nom">${modele.nom}${seance.legere ? '<small>Semaine légère</small>' : ''}</span>
          <span class="seance-compteur">${seance.index + 1} / ${total}</span>
        </div>
        <div class="avancement" style="grid-template-columns: repeat(${total}, minmax(0, 1fr))">
          ${seance.exercices.map((e, i) => `
            <button type="button" data-action="aller" data-index="${i}" aria-label="Exercice ${i + 1} : ${e.nom}" ${i === seance.index ? 'aria-current="step"' : ''}>
              <span class="${i <= seance.index ? 'atteint' : ''}"></span>
            </button>`).join('')}
        </div>
      </header>

      <div class="seance-corps">
        <section class="fiche">
          <div class="vignette">${ILLUSTRATIONS[exercice.nom] ?? icone(materiel.trace, 52, 1.8, materiel.nom)}</div>
          <div class="fiche-texte">
            <h1>${exercice.nom}</h1>
            <span>${exercice.sets.length} × ${exercice.reps} reps</span>
            ${choixDeRemplacement(exercice).choix.length ? `<button type="button" class="machine-prise" data-action="remplacer">${icone(ECHANGE, 16, 2.2)}Machine prise ?</button>` : ''}
          </div>
        </section>

        <div class="record" role="status" hidden>
          ${icone(TROPHEE, 20, 2.2)}
          <strong></strong>
          <span></span>
        </div>

        <section class="bloc-poids" aria-label="Poids">
          <button type="button" data-action="poids" data-sens="-1" aria-label="Moins ${palier} kg">−</button>
          <label class="saisie-poids">
            <span class="valeur-poids">
              <span class="champ-ajuste">
                <input id="saisie-poids" type="text" size="1" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="6" aria-label="Poids en kg, toucher pour taper">
              </span>
              <span>kg</span>
            </span>
            ${exercice.materiel === 'corps' ? '<small>lest ajouté</small>' : ''}
            ${exercice.assistance ? '<small>kg d’aide</small>' : ''}
          </label>
          <button type="button" data-action="poids" data-sens="1" aria-label="Plus ${palier} kg">+</button>
        </section>

        <section class="series" aria-label="Séries">
          ${exercice.sets.map((_, i) => `
            <div class="serie" data-serie="${i}">
              <span class="serie-numero">S${i + 1}<small></small></span>
              <div class="serie-reps">
                <button type="button" data-action="reps" data-index="${i}" data-sens="-1" aria-label="Une rep de moins">−</button>
                <input type="text" inputmode="numeric" enterkeyhint="done" autocomplete="off" maxlength="3" data-reps="${i}" aria-label="Reps de la série ${i + 1}, toucher pour taper">
                <button type="button" data-action="reps" data-index="${i}" data-sens="1" aria-label="Une rep de plus">+</button>
              </div>
              <button type="button" class="valider" data-action="valider" data-index="${i}" aria-label="Valider la série ${i + 1}">${icone(COCHE, 22, 3)}</button>
            </div>`).join('')}
        </section>

        <section class="repos" aria-label="Repos">
          <div>
            <span class="repos-titre">Repos</span>
            <span class="repos-temps" role="timer"></span>
          </div>
          <button type="button" class="passer" data-action="passer">Passer</button>
        </section>

        <p class="alerte" role="alert"></p>

        <button type="button" class="bouton-suivant" data-action="suivant">${dernier ? 'Terminer la séance' : 'Exercice suivant'}</button>
      </div>`;

    majValeurs();
    majRepos();
  }

  // ---------- Mise à jour des chiffres, sans redessiner (le clavier reste ouvert) ----------

  function ecrire(champ, texte) {
    if (champ !== document.activeElement) champ.value = texte;
    // Le champ du poids prend juste la largeur de son texte (voir style.css).
    if (champ.id === 'saisie-poids') champ.parentElement.dataset.texte = champ.value || '0';
  }

  function majRecord() {
    const bandeau = trouver('.record');
    const record = recordEnCours(seance, exerciceAffiche().nom, records);
    bandeau.hidden = !record;
    if (!record) return;
    bandeau.querySelector('strong').textContent = `Nouveau record : ${formaterNombre(record.poids)} kg`;
    bandeau.querySelector('span').textContent = `avant ${formaterNombre(record.ancien)} kg`;
  }

  function majValeurs() {
    const exercice = exerciceAffiche();
    majRecord();
    // Plus de série à faire : plus rien à remplacer.
    const bouton = trouver('.machine-prise');
    if (bouton) bouton.hidden = seriesRestantes(exercice) === 0;
    ecrire(trouver('#saisie-poids'), formaterNombre(exercice.poids));
    exercice.sets.forEach((set, i) => {
      const ligne = trouver(`[data-serie="${i}"]`);
      ligne.classList.toggle('validee', set.valide);
      ligne.querySelector('.valider').setAttribute('aria-pressed', set.valide);
      // Si une série validée a un autre poids que celui affiché, on le montre.
      ligne.querySelector('small').textContent =
        set.valide && set.poids !== exercice.poids ? `${formaterNombre(set.poids)} kg` : '';
      ecrire(ligne.querySelector('input'), String(set.reps));
    });
  }

  // ---------- Chrono de repos ----------
  // On retient l'HEURE de fin : le temps reste juste même si on quitte l'appli.

  function majRepos() {
    const bloc = trouver('.repos');
    if (!bloc) return;
    const restant = seance.repos ? Math.max(0, Math.ceil((seance.repos.fin - Date.now()) / 1000)) : null;
    const etat = restant === null ? 'attente' : (restant > 0 ? 'en-cours' : 'fini');
    let texte = 'Go !';
    if (etat === 'attente') texte = formaterDuree(REPOS[exerciceAffiche().reps]);
    if (etat === 'en-cours') texte = formaterDuree(restant);

    bloc.dataset.etat = etat;
    const temps = bloc.querySelector('.repos-temps');
    if (temps.textContent !== texte) temps.textContent = texte;

    if (etat === 'fini' && !seance.repos.signale) {
      seance.repos.signale = true;
      navigator.vibrate?.([200, 100, 200]); // ignoré par l'iPhone
      sauver();
    }
  }

  // ---------- Actions ----------

  function basculerSerie(i) {
    const exercice = exerciceAffiche();
    const set = exercice.sets[i];
    if (set.valide) {
      Object.assign(set, { valide: false, poids: null, valideA: null });
      // On annule le chrono lancé par cette série.
      if (seance.repos?.exercice === seance.index && seance.repos.serie === i) seance.repos = null;
    } else {
      Object.assign(set, { valide: true, poids: exercice.poids, valideA: Date.now() });
      // Pas de repos après la dernière série de l'exercice.
      seance.repos = exercice.sets.some((s) => !s.valide)
        ? { fin: Date.now() + REPOS[exercice.reps] * 1000, exercice: seance.index, serie: i }
        : null;
    }
  }

  function allerA(index) {
    seance.index = index;
    if (seance.repos && seance.repos.fin <= Date.now()) seance.repos = null;
    sauver();
    dessiner();
    ecran.querySelector('.seance-corps').scrollTop = 0;
  }

  async function terminer() {
    if (finie) return;
    if (nombreValidees(seance) === 0) {
      const reponse = await demander({
        titre: 'Aucune série validée',
        texte: 'Il n’y a rien à enregistrer.',
        choix: [
          { libelle: 'Continuer la séance', valeur: 'continuer', genre: 'principal' },
          { libelle: 'Abandonner', valeur: 'abandonner' },
        ],
      });
      if (reponse === 'abandonner') await abandonner(false);
      return;
    }
    finie = true;
    try {
      await terminerSeance(versSeanceTerminee(seance));
      location.replace(`#fin=${seance.id}`);
    } catch (erreur) {
      finie = false;
      console.error(erreur);
      trouver('.alerte').textContent = 'La séance n’a pas pu être enregistrée. Réessaie.';
    }
  }

  async function abandonner(confirmer = true) {
    const validees = nombreValidees(seance);
    if (confirmer && validees > 0) {
      const reponse = await demander({
        titre: 'Abandonner la séance ?',
        texte: `${validees > 1 ? `Les ${validees} séries validées seront effacées` : 'La série validée sera effacée'}. C’est définitif.`,
        choix: [
          { libelle: 'Continuer la séance', valeur: 'continuer', genre: 'principal' },
          { libelle: 'Oui, tout effacer', valeur: 'effacer' },
        ],
      });
      if (reponse !== 'effacer') return;
    }
    finie = true;
    try {
      await supprimerSeanceEnCours();
      location.replace('#accueil');
    } catch (erreur) {
      finie = false;
      console.error(erreur);
      trouver('.alerte').textContent = 'La séance n’a pas pu être effacée. Réessaie.';
    }
  }

  async function quitter() {
    const choix = [{ libelle: 'Reprendre plus tard', valeur: 'plus-tard', genre: 'principal' }];
    if (nombreValidees(seance) > 0) choix.push({ libelle: 'Terminer', valeur: 'terminer' });
    choix.push(
      { libelle: 'Abandonner', valeur: 'abandonner' },
      { libelle: 'Continuer la séance', valeur: null, genre: 'lien' },
    );
    const reponse = await demander({ titre: 'Quitter la séance', choix });

    if (reponse === 'plus-tard') {
      seance.pausee = true;
      await sauver();
      location.replace('#accueil');
    }
    if (reponse === 'terminer') await terminer();
    if (reponse === 'abandonner') await abandonner();
  }

  async function proposerRemplacement() {
    const index = seance.index;
    const exercice = exerciceAffiche();
    const { muscles, choix } = choixDeRemplacement(exercice);
    const reponse = await demander({
      titre: 'Remplacer par',
      texte: `Même muscle travaillé : ${muscles}`,
      choix: [
        ...choix.map((c) => ({
          valeur: c.nom,
          genre: 'alternative',
          libelle: `<span class="tuile">${icone(MATERIELS[c.materiel].trace, 24, 1.8)}</span><span><strong>${c.nom}</strong><small>${MATERIELS[c.materiel].nom}${c.prevu ? ' · prévu au programme' : ''}</small></span>`,
        })),
        { libelle: 'Annuler', valeur: null, genre: 'lien' },
      ],
    });
    const choisi = choix.find((c) => c.nom === reponse);
    if (!choisi || finie) return;
    remplacer(seance, index, choisi, historique, reglages);
    sauver();
    dessiner();
  }

  async function suivant() {
    if (seance.index < seance.exercices.length - 1) {
      allerA(seance.index + 1);
      return;
    }
    const restantes = nombreRestantes(seance);
    if (restantes > 0 && nombreValidees(seance) > 0) {
      const reponse = await demander({
        titre: 'Terminer la séance ?',
        texte: restantes > 1 ? `Il reste ${restantes} séries non validées.` : 'Il reste 1 série non validée.',
        choix: [
          { libelle: 'Continuer la séance', valeur: 'continuer', genre: 'principal' },
          { libelle: 'Terminer quand même', valeur: 'terminer' },
        ],
      });
      if (reponse !== 'terminer') return;
    }
    await terminer();
  }

  racine.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton || finie) return;
    // On ferme d'abord le clavier, sinon le champ ne serait pas mis à jour.
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
    garderAllume();

    const { action } = bouton.dataset;
    const index = Number(bouton.dataset.index);
    const sens = Number(bouton.dataset.sens);
    const exercice = exerciceAffiche();

    if (action === 'quitter') { quitter(); return; }
    if (action === 'remplacer') { proposerRemplacement(); return; }
    if (action === 'aller') { allerA(index); return; }
    if (action === 'suivant') { suivant(); return; }

    if (action === 'poids') exercice.poids = Math.min(999, Math.max(0, arrondir(exercice.poids + sens * palierDe(exercice))));
    if (action === 'reps') exercice.sets[index].reps = Math.min(999, Math.max(0, exercice.sets[index].reps + sens));
    if (action === 'valider') basculerSerie(index);
    if (action === 'passer' && seance.repos) Object.assign(seance.repos, { fin: Date.now(), signale: true });

    majValeurs();
    majRepos();
    sauver();
  });

  // ---------- Saisie au clavier ----------

  racine.addEventListener('input', (evenement) => {
    const champ = evenement.target;
    const estPoids = champ.id === 'saisie-poids';
    const propre = champ.value.replace(estPoids ? /[^0-9.,]/g : /[^0-9]/g, '');
    if (propre !== champ.value) champ.value = propre;

    // On enregistre pendant la frappe ; un champ vide garde l'ancienne valeur.
    const nombre = lireNombre(propre);
    if (nombre !== null) {
      const exercice = exerciceAffiche();
      if (estPoids) exercice.poids = nombre;
      else exercice.sets[Number(champ.dataset.reps)].reps = nombre;
      sauver();
    }
    majValeurs();
  });

  // Toucher un chiffre le sélectionne : on tape directement le nouveau.
  racine.addEventListener('focusin', (evenement) => {
    const champ = evenement.target;
    if (champ.tagName !== 'INPUT') return;
    setTimeout(() => champ.setSelectionRange(0, champ.value.length), 0);
  });

  racine.addEventListener('focusout', (evenement) => {
    if (evenement.target.tagName !== 'INPUT') return;
    // "focusout" arrive avant que le champ perde vraiment la main.
    setTimeout(() => {
      if (trouver('.series')) majValeurs();
      window.scrollTo(0, 0); // remet l'écran en place après le clavier (iPhone)
    }, 0);
  });

  racine.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Enter') evenement.target.blur?.();
  });

  // ---------- Écran gardé allumé ----------

  let verrou = null;
  let demandeEnCours = false;
  let quittee = false;

  async function garderAllume() {
    if (!navigator.wakeLock || demandeEnCours || (verrou && !verrou.released)) return;
    if (document.visibilityState !== 'visible') return;
    demandeEnCours = true;
    try {
      verrou = await navigator.wakeLock.request('screen');
      if (quittee) verrou.release();
    } catch {
      // Refusé (batterie faible par exemple) : la séance continue normalement.
    }
    demandeEnCours = false;
  }

  function auRetour() {
    if (document.visibilityState !== 'visible') return;
    garderAllume();
    majRepos();
  }

  // ---------- Démarrage ----------

  if (seance.pausee) {
    seance.pausee = false;
    sauver();
  }
  dessiner();
  garderAllume();
  const tic = setInterval(majRepos, 250);
  document.addEventListener('visibilitychange', auRetour);

  // Ce qu'il faut arrêter quand on quitte cet écran.
  return () => {
    quittee = true;
    clearInterval(tic);
    document.removeEventListener('visibilitychange', auRetour);
    verrou?.release().catch(() => {});
  };
}
