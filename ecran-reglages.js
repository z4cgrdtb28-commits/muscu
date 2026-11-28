// L'ÉCRAN RÉGLAGES (ouvert avec le rond de l'Accueil).
import { PROGRAMME, trouverExercice } from './programme.js';
import { icone } from './icones.js';
import {
  listerSeances, listerPesees, lireSeanceEnCours, enregistrerPesee, enregistrerReglages,
  effacerSeancesEtPesees, ajouterDonnees, remplacerDonnees,
} from './base-de-donnees.js';
import { lireReglages, palierPour, semaineDuCycle, DUREE_CYCLE } from './reglages.js';
import { creerFichierSauvegarde, partagerOuTelecharger, lireSauvegarde } from './sauvegarde.js';
import { genererExemples } from './exemples.js';
import {
  arrondir, formaterNombre, lireNombre, dateLocale, dateDepuisTexte, estUneDate,
  formaterDateLongue, echapper,
} from './formats.js';
import { demander } from './feuille.js';
import { mesuresAffichage } from './hauteur.js';

const pluriel = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;
const resumer = (seances, pesees) => `${pluriel(seances.length, 'séance')} et ${pluriel(pesees.length, 'pesée')}`;
const jour = (texte) => formaterDateLongue(dateDepuisTexte(texte));

export async function afficherReglages(ecran, parametre, estActuel) {
  let reglages;
  let seances;
  let pesees;
  let enCours;
  let poidsSaisi; // le poids du corps affiché dans le champ
  let message = ''; // confirmation affichée dans "Mes données"
  const ouverts = new Set(); // listes de paliers dépliées

  ecran.innerHTML = '<div class="reglages"></div>';
  const racine = ecran.firstElementChild;
  const trouver = (selecteur) => racine.querySelector(selecteur);

  async function charger() {
    [reglages, seances, pesees, enCours] = await Promise.all([
      lireReglages(), listerSeances(), listerPesees(), lireSeanceEnCours(),
    ]);
    poidsSaisi = pesees.at(-1)?.kg ?? null;
  }

  function signalerErreur(erreur, texte = 'L’enregistrement sur le téléphone a échoué.') {
    console.error(erreur);
    const alerte = trouver('.alerte');
    if (alerte) alerte.textContent = texte;
  }

  const sauverReglages = () => enregistrerReglages(reglages).catch(signalerErreur);

  // ---------- Les différentes cartes ----------

  function cartePoids() {
    const derniere = pesees.at(-1);
    let explication = 'Aucun poids enregistré pour l’instant.';
    if (derniere) explication = `Dernier poids : ${formaterNombre(derniere.kg)} kg, ${jour(derniere.date)}.`;
    // Les nouvelles pesées se font sur l'Accueil. Ici, on corrige la dernière.
    return `
      <section class="carte">
        <h2>Poids du corps</h2>
        <p>${explication}</p>
        <div class="reglage-ligne">
          <button type="button" class="rond" data-action="corps" data-sens="-1" aria-label="Moins 0,5 kg">−</button>
          <label class="nombre-saisi"><input id="poids-corps" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="5" placeholder="—" aria-label="Poids du corps en kg" value="${poidsSaisi === null ? '' : formaterNombre(poidsSaisi)}"> kg</label>
          <button type="button" class="rond" data-action="corps" data-sens="1" aria-label="Plus 0,5 kg">+</button>
        </div>
        <button type="button" class="choix" data-action="enregistrer-poids">${derniere ? 'Corriger le dernier poids' : 'Enregistrer ce poids'}</button>
        <p class="retour-poids" role="status"></p>
      </section>`;
  }

  function texteCycle() {
    const debut = reglages.debutCycle ?? seances[0]?.date;
    if (!debut) return 'Le cycle commencera à ta première séance.';
    const origine = reglages.debutCycle ? 'Date choisie' : 'Date de ta première séance';
    return `${origine} : ${jour(debut)}. Cette semaine : semaine ${semaineDuCycle(debut, new Date())} sur ${DUREE_CYCLE}${semaineDuCycle(debut, new Date()) === DUREE_CYCLE ? ' (légère)' : ''}.`;
  }

  function carteCycle() {
    return `
      <section class="carte">
        <h2>Cycle de 7 semaines</h2>
        <label class="champ">
          <span>Début du cycle</span>
          <input id="debut-cycle" type="date" value="${reglages.debutCycle ?? seances[0]?.date ?? ''}">
        </label>
        <p class="texte-cycle">${texteCycle()}</p>
        <button type="button" class="choix" data-action="cycle-auto" ${reglages.debutCycle ? '' : 'hidden'}>Revenir à ma première séance</button>
        <div class="reglage-ligne">
          <span class="reglage-nom">Semaine légère : poids réduits de</span>
          <button type="button" class="rond" data-action="reduction" data-sens="-1" aria-label="Moins 5 %">−</button>
          <span class="valeur reduction">${reglages.reductionLegere} %</span>
          <button type="button" class="rond" data-action="reduction" data-sens="1" aria-label="Plus 5 %">+</button>
        </div>
      </section>`;
  }

  function cartePaliers() {
    const ligne = (exercice) => `
      <li class="reglage-ligne">
        <span class="reglage-nom">${exercice.nom}</span>
        <button type="button" class="rond" data-action="palier" data-sens="-1" data-nom="${exercice.nom}" aria-label="Diminuer le palier : ${exercice.nom}">−</button>
        <span class="valeur" data-palier="${exercice.nom}">${formaterNombre(palierPour(exercice, reglages))} kg</span>
        <button type="button" class="rond" data-action="palier" data-sens="1" data-nom="${exercice.nom}" aria-label="Augmenter le palier : ${exercice.nom}">+</button>
      </li>`;
    // Les exercices de la séance, puis leurs remplacements (chacun une fois).
    const lignes = (seance) => {
      const prevus = seance.exercices.map((e) => e.nom);
      const autres = [...new Map(seance.exercices.flatMap((e) => e.remplacements)
        .filter((r) => !prevus.includes(r.nom))
        .map((r) => [r.nom, r])).values()];
      return `${seance.exercices.map(ligne).join('')}<li class="reglage-groupe">Remplacements</li>${autres.map(ligne).join('')}`;
    };

    return `
      <section class="carte">
        <h2>Paliers</h2>
        <p>Les kg ajoutés quand tu réussis le haut de la fourchette.</p>
        ${PROGRAMME.map((seance) => `
          <details data-liste="${seance.id}" ${ouverts.has(seance.id) ? 'open' : ''}>
            <summary><span class="pastille"></span>${seance.nom}</summary>
            <ul>${lignes(seance)}</ul>
          </details>`).join('')}
      </section>`;
  }

  function carteDonnees() {
    const vide = seances.length === 0 && pesees.length === 0 && !enCours;
    const exemples = seances.some((s) => s.exemple) || pesees.some((p) => p.exemple);
    const sauvegarde = reglages.derniereSauvegarde
      ? `Dernier export : ${jour(reglages.derniereSauvegarde)}.`
      : 'Aucun export pour l’instant.';
    return `
      <section class="carte">
        <h2>Mes données</h2>
        <p>Sur ce téléphone : ${resumer(seances, pesees)}.${exemples ? ' <strong>Des données d’exemple sont présentes.</strong>' : ''}</p>
        <p class="texte-sauvegarde">${sauvegarde}</p>
        <button type="button" class="choix principal" data-action="exporter">Exporter mes données</button>
        <label class="choix bouton-fichier">Restaurer une sauvegarde
          <input id="fichier-import" type="file" accept=".json,application/json">
        </label>
        <button type="button" class="choix" data-action="effacer" ${vide ? 'disabled' : ''}>Effacer mes séances et pesées</button>
        ${vide ? '<button type="button" class="choix" data-action="exemples">Charger des données d’exemple</button>' : ''}
        <p class="retour-donnees" role="status">${echapper(message)}</p>
      </section>`;
  }

  function dessiner() {
    const defilement = trouver('.reglages-corps')?.scrollTop ?? 0;
    racine.innerHTML = `
      <header class="reglages-entete">
        <a href="#accueil" class="retour" aria-label="Retour à l’accueil">${icone('M15 5l-7 7 7 7', 22, 2.4)}</a>
        <h1 class="titre">Réglages</h1>
      </header>
      <div class="reglages-corps">
        <p class="alerte" role="alert"></p>
        <section class="carte">
          <label class="champ">
            <span>Prénom</span>
            <input id="prenom" type="text" maxlength="30" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Ton prénom" value="${echapper(reglages.prenom)}">
          </label>
          <p>Il reste sur ce téléphone et dans tes sauvegardes.</p>
        </section>
        ${cartePoids()}
        ${carteCycle()}
        ${cartePaliers()}
        ${carteDonnees()}
        <p class="carte-mesures">Affichage (version 17) : ${mesuresAffichage()}</p>
      </div>`;
    trouver('.reglages-corps').scrollTop = defilement;
    racine.querySelectorAll('details').forEach((liste) => {
      liste.addEventListener('toggle', () => {
        if (liste.open) ouverts.add(liste.dataset.liste);
        else ouverts.delete(liste.dataset.liste);
      });
    });
  }

  async function recharger(texte = '') {
    await charger();
    if (!estActuel()) return;
    message = texte;
    dessiner();
  }

  // ---------- Les actions sur les données ----------

  async function exporter() {
    const maintenant = new Date();
    // Le fichier est fabriqué tout de suite : l'iPhone n'ouvre le menu de
    // partage que juste après l'appui.
    const fichier = creerFichierSauvegarde({ seances, pesees, reglages }, maintenant);
    const resultat = await partagerOuTelecharger(fichier);
    if (resultat === 'annule') return;
    reglages.derniereSauvegarde = dateLocale(maintenant);
    await enregistrerReglages(reglages);
    await recharger(resultat === 'partage'
      ? 'Sauvegarde créée. Vérifie qu’elle est bien rangée dans Fichiers.'
      : `Fichier téléchargé : ${fichier.name}`);
  }

  async function importer(fichier) {
    let contenu;
    try {
      if (fichier.size > 20_000_000) throw new Error('Ce fichier est trop gros pour être une sauvegarde.');
      contenu = lireSauvegarde(await fichier.text());
    } catch (erreur) {
      await demander({
        titre: 'Import impossible',
        texte: echapper(erreur.message),
        choix: [{ libelle: 'Fermer', valeur: null, genre: 'principal' }],
      });
      return;
    }
    const reponse = await demander({
      titre: 'Remplacer les données ?',
      texte: `La sauvegarde contient ${resumer(contenu.seances, contenu.pesees)}. Elle remplacera les réglages et les données de ce téléphone (${resumer(seances, pesees)}).${enCours ? ' La séance en cours sera effacée.' : ''}`,
      choix: [
        { libelle: 'Annuler', valeur: null, genre: 'principal' },
        { libelle: 'Remplacer', valeur: 'remplacer' },
      ],
    });
    if (reponse !== 'remplacer' || !estActuel()) return;
    await remplacerDonnees(contenu);
    await recharger('Sauvegarde importée.');
  }

  async function effacer() {
    const reponse = await demander({
      titre: 'Tout effacer ?',
      texte: `${resumer(seances, pesees)}${enCours ? ', ainsi que la séance en cours,' : ''} seront effacées définitivement. Les réglages sont gardés. Pour garder une copie, exporte d’abord.`,
      choix: [
        { libelle: 'Annuler', valeur: null, genre: 'principal' },
        { libelle: 'Oui, effacer', valeur: 'effacer' },
      ],
    });
    if (reponse !== 'effacer' || !estActuel()) return;
    await effacerSeancesEtPesees();
    await recharger('Séances et pesées effacées.');
  }

  async function chargerExemples() {
    // Jamais de mélange avec de vraies données.
    await charger();
    if (seances.length > 0 || pesees.length > 0 || enCours) return;
    await ajouterDonnees(genererExemples(new Date(), reglages));
    await recharger('Données d’exemple chargées. Efface-les avant de commencer pour de vrai.');
  }

  async function enregistrerPoidsCorps() {
    const retour = trouver('.retour-poids');
    if (poidsSaisi === null || poidsSaisi < 20 || poidsSaisi > 300) {
      retour.textContent = 'Saisis un poids entre 20 et 300 kg.';
      return;
    }
    // Corriger garde la date d'origine.
    const derniere = pesees.at(-1);
    await enregistrerPesee({ ...derniere, date: derniere?.date ?? dateLocale(new Date()), kg: poidsSaisi });
    await recharger();
    const nouveau = trouver('.retour-poids');
    if (nouveau) nouveau.textContent = 'Poids enregistré.';
  }

  // ---------- Écoute des appuis et de la frappe ----------

  racine.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('button[data-action]');
    if (!bouton) return;
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
    const { action, nom } = bouton.dataset;
    const sens = Number(bouton.dataset.sens);

    if (action === 'corps') {
      poidsSaisi = poidsSaisi === null ? 70 : arrondir(Math.min(300, Math.max(20, poidsSaisi + sens * 0.5)));
      trouver('#poids-corps').value = formaterNombre(poidsSaisi);
    }
    if (action === 'reduction') {
      reglages.reductionLegere = Math.min(50, Math.max(0, reglages.reductionLegere + sens * 5));
      trouver('.reduction').textContent = `${reglages.reductionLegere} %`;
      sauverReglages();
    }
    if (action === 'palier') {
      const exercice = trouverExercice(nom);
      const valeur = arrondir(Math.min(20, Math.max(0.5, palierPour(exercice, reglages) + sens * 0.5)));
      reglages.paliers[nom] = valeur;
      racine.querySelectorAll('[data-palier]').forEach((element) => {
        if (element.dataset.palier === nom) element.textContent = `${formaterNombre(valeur)} kg`;
      });
      sauverReglages();
    }
    if (action === 'cycle-auto') {
      reglages.debutCycle = null;
      sauverReglages().then(() => { if (estActuel()) dessiner(); });
    }
    if (action === 'enregistrer-poids') enregistrerPoidsCorps().catch(signalerErreur);
    if (action === 'exporter') exporter().catch((e) => signalerErreur(e, 'L’export a échoué. Réessaie.'));
    if (action === 'effacer') effacer().catch(signalerErreur);
    if (action === 'exemples') {
      bouton.disabled = true;
      chargerExemples().catch(signalerErreur);
    }
  });

  racine.addEventListener('input', (evenement) => {
    const champ = evenement.target;
    if (champ.id === 'prenom') {
      reglages.prenom = champ.value.trim();
      sauverReglages();
    }
    if (champ.id === 'poids-corps') {
      const propre = champ.value.replace(/[^0-9.,]/g, '');
      if (propre !== champ.value) champ.value = propre;
      poidsSaisi = lireNombre(propre);
    }
  });

  racine.addEventListener('change', (evenement) => {
    const champ = evenement.target;
    if (champ.id === 'debut-cycle') {
      reglages.debutCycle = estUneDate(champ.value) ? champ.value : null;
      sauverReglages();
      trouver('.texte-cycle').textContent = texteCycle();
      trouver('[data-action="cycle-auto"]').hidden = !reglages.debutCycle;
    }
    if (champ.id === 'fichier-import' && champ.files[0]) {
      const [fichier] = champ.files;
      champ.value = ''; // permet de rechoisir le même fichier
      importer(fichier).catch((e) => signalerErreur(e, 'L’import a échoué. Tes données n’ont pas changé.'));
    }
  });

  racine.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Enter' && evenement.target.tagName === 'INPUT') evenement.target.blur();
  });

  racine.addEventListener('focusin', (evenement) => {
    const champ = evenement.target;
    if (champ.id === 'poids-corps') setTimeout(() => champ.setSelectionRange(0, champ.value.length), 0);
  });

  racine.addEventListener('focusout', (evenement) => {
    if (evenement.target.tagName === 'INPUT') setTimeout(() => window.scrollTo(0, 0), 0);
  });

  await charger();
  if (estActuel()) dessiner();
  return null;
}
