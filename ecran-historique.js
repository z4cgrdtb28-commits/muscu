// L'ÉCRAN HISTORIQUE : calendrier, détail d'un jour, correction, suppression.
import { PROGRAMME, trouverExercice } from './programme.js';
import { icone } from './icones.js';
import {
  listerSeances, lireSeanceEnCours, modifierSeance, supprimerSeance,
} from './base-de-donnees.js';
import { lireReglages, palierPour } from './reglages.js';
import { demarrerSeance } from './demarrer-seance.js';
import {
  calendrierDuMois, jourParDefaut, exercicesDeLaSeance, appliquerCorrection,
} from './calculs-historique.js';
import {
  arrondir, formaterNombre, lireNombre, formaterDureeSeance, formaterDateLongue,
  dateDepuisTexte, echapper,
} from './formats.js';
import { demander } from './feuille.js';

const ICONE_CRAYON = 'M4 20h4L19 9l-4-4L4 16z';
const ICONE_GAUCHE = 'M15 5l-7 7 7 7';
const ICONE_DROITE = 'M9 5l7 7-7 7';

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const modeleDe = (type) => PROGRAMME.find((s) => s.id === type);
const dateDe = (texte) => majuscule(formaterDateLongue(dateDepuisTexte(texte)));
const numeroDuMois = (annee, mois) => annee * 12 + mois;

export async function afficherHistorique(ecran, parametre, estActuel) {
  let seances;
  let enCours;
  let reglages;
  const maintenant = new Date();
  let annee = maintenant.getFullYear();
  let mois = maintenant.getMonth();
  let choisi = null; // date du jour affiché, ex. "2026-11-27"
  let edition = null; // correction en cours

  ecran.innerHTML = '<div class="historique"></div>';
  const racine = ecran.firstElementChild;
  const trouver = (selecteur) => racine.querySelector(selecteur);
  const calendrier = () => calendrierDuMois(annee, mois, seances, new Date());

  async function charger() {
    [seances, enCours, reglages] = await Promise.all([
      listerSeances(), lireSeanceEnCours(), lireReglages(),
    ]);
  }

  function signaler(erreur) {
    console.error(erreur);
    trouver('.alerte').textContent = 'L’enregistrement sur le téléphone a échoué. Réessaie.';
  }

  // ---------- Le calendrier ----------

  function caseDuJour(jour) {
    const types = [...new Set(jour.faites.map((s) => s.type))];
    let style = '';
    if (types.length === 1) style = `--jour: ${modeleDe(types[0]).couleur}`;
    // Deux séances différentes le même jour : la case a les deux couleurs.
    if (types.length > 1) {
      style = `--jour: linear-gradient(135deg, ${modeleDe(types[0]).couleur} 50%, ${modeleDe(types[1]).couleur} 50%)`;
    }
    let description = 'repos';
    if (jour.etat === 'faite') description = jour.faites.map((s) => modeleDe(s.type).nom).join(' et ');
    if (jour.etat === 'ratee') description = 'séance ratée';
    if (jour.etat === 'a-faire') description = 'aujourd’hui';
    return `
      <button type="button" class="h-case h-${jour.etat}${jour.estAujourdhui ? ' aujourdhui' : ''}" style="${style}"
        data-jour="${jour.texte}" aria-label="${jour.numero} : ${description}" aria-pressed="${jour.texte === choisi}"
        ${jour.etat === 'repos' ? 'disabled' : ''}>${jour.numero}</button>`;
  }

  function carteCalendrier(cal) {
    const nomMois = majuscule(new Date(annee, mois, 1).toLocaleDateString('fr-FR', { month: 'long' }));
    const premier = seances.length ? dateDepuisTexte(seances[0].date) : maintenant;
    const actuel = numeroDuMois(annee, mois);
    const avant = actuel > numeroDuMois(premier.getFullYear(), premier.getMonth());
    const apres = actuel < numeroDuMois(maintenant.getFullYear(), maintenant.getMonth());
    return `
      <section class="h-carte h-calendrier" aria-label="Calendrier de ${nomMois} ${annee}">
        <div class="h-mois">
          <button type="button" class="h-fleche" data-action="mois" data-sens="-1" aria-label="Mois précédent" ${avant ? '' : 'disabled'}>${icone(ICONE_GAUCHE, 20, 2.4)}</button>
          <h2>${nomMois}${annee === maintenant.getFullYear() ? '' : ` ${annee}`}</h2>
          <button type="button" class="h-fleche" data-action="mois" data-sens="1" aria-label="Mois suivant" ${apres ? '' : 'disabled'}>${icone(ICONE_DROITE, 20, 2.4)}</button>
        </div>
        <div class="h-bilan">
          <span class="h-faites"><strong>${cal.faites} / ${cal.prevues}</strong> faites</span>
          <span class="h-ratees"><strong>${cal.ratees}</strong> ratée${cal.ratees > 1 ? 's' : ''}</span>
        </div>
        <div class="h-lettres" aria-hidden="true">${[...'LMMJVSD'].map((l) => `<span>${l}</span>`).join('')}</div>
        <div class="h-grille">${'<span></span>'.repeat(cal.decalage)}${cal.jours.map(caseDuJour).join('')}</div>
        <div class="h-legende">
          ${PROGRAMME.map((s) => `<span><i style="background: ${s.couleur}"></i>${s.nom}</span>`).join('')}
        </div>
      </section>`;
  }

  // ---------- Le détail d'un jour ----------

  function editeur(exercice) {
    const palier = formaterNombre(palierPour(trouverExercice(exercice.nom), reglages));
    const champ = (type, index, valeur, nom) => `
      <input type="text" inputmode="${type === 'poids' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off"
        maxlength="${type === 'poids' ? 6 : 3}" data-champ="${type}" data-index="${index}" aria-label="${nom}" value="${formaterNombre(valeur)}">`;
    const reglage = (type, index, valeur, nom, unite) => `
      <div class="h-reglage">
        <button type="button" data-action="regler" data-type="${type}" data-index="${index}" data-sens="-1" aria-label="${nom} : moins">−</button>
        <label>${champ(type, index, valeur, nom)}<span>${unite}</span></label>
        <button type="button" data-action="regler" data-type="${type}" data-index="${index}" data-sens="1" aria-label="${nom} : plus">+</button>
      </div>`;

    const lignes = edition.series.map((serie, i) => `
      <div class="h-serie-edition">
        <span>Série ${serie.numero}</span>
        ${edition.parSerie ? reglage('poids', i, serie.poids, `Poids de la série ${serie.numero}`, 'kg') : ''}
        ${reglage('reps', i, serie.reps, `Reps de la série ${serie.numero}`, 'reps')}
      </div>`).join('');

    return `
      <div class="h-editeur" data-palier="${palier}">
        ${edition.parSerie ? '' : `
          <div class="h-serie-edition">
            <span>Poids</span>
            ${reglage('poids', -1, edition.series[0].poids, 'Poids', 'kg')}
          </div>`}
        ${lignes}
        ${edition.parSerie || exercice.series.length < 2 ? '' : '<button type="button" class="h-lien" data-action="par-serie">Un poids différent par série</button>'}
        <div class="h-boutons">
          <button type="button" class="choix" data-action="annuler">Annuler</button>
          <button type="button" class="choix principal" data-action="enregistrer">Enregistrer</button>
        </div>
      </div>`;
  }

  function ligneExercice(seance, exercice) {
    const ouvert = edition?.id === seance.id && edition.nom === exercice.nom;
    const auPoidsDuCorps = trouverExercice(exercice.nom).materiel === 'corps';
    const pastilles = exercice.series.map((serie) => `<span class="h-pastille">${serie.reps}${exercice.memePoids ? '' : ` <small>× ${formaterNombre(serie.poids)} kg</small>`}</span>`).join('');
    return `
      <li class="h-exercice${ouvert ? ' ouvert' : ''}">
        <div class="h-exercice-haut">
          <div class="h-exercice-texte">
            <span class="h-exercice-nom">${echapper(exercice.nom)}</span>
            <span class="h-pastilles">${pastilles}${exercice.corrige ? '<span class="h-corrige">Corrigé</span>' : ''}</span>
          </div>
          ${exercice.memePoids ? `<span class="h-poids">${formaterNombre(exercice.series[0].poids)}<small> kg${auPoidsDuCorps ? ' lest' : ''}</small></span>` : ''}
          <button type="button" class="h-crayon" data-action="corriger" data-seance="${seance.id}" data-nom="${echapper(exercice.nom)}" aria-label="Corriger ${echapper(exercice.nom)}" aria-expanded="${ouvert}">${icone(ICONE_CRAYON, 18)}</button>
        </div>
        ${ouvert ? editeur(exercice) : ''}
      </li>`;
  }

  function carteSeance(seance) {
    const modele = modeleDe(seance.type);
    const nombre = seance.series.length;
    return `
      <section class="h-carte h-detail">
        <header>
          <div>
            <span class="h-date">${dateDe(seance.date)}</span>
            <h3><i style="background: ${modele.couleur}"></i>${modele.nom}</h3>
          </div>
          <span class="h-resume">${formaterDureeSeance(seance.fin - seance.debut)}<br>${nombre} série${nombre > 1 ? 's' : ''}</span>
        </header>
        <ul>${exercicesDeLaSeance(seance).map((e) => ligneExercice(seance, e)).join('')}</ul>
        <button type="button" class="h-supprimer" data-action="supprimer" data-seance="${seance.id}">Supprimer la séance</button>
      </section>`;
  }

  function detail(cal) {
    const jour = cal.jours.find((j) => j.texte === choisi);
    if (!jour) {
      return `<p class="h-carte h-vide">${seances.length ? 'Aucune séance ce mois-ci.' : 'Ta première séance apparaîtra ici.'}</p>`;
    }
    if (jour.etat === 'faite') return jour.faites.map(carteSeance).join('');
    if (jour.etat === 'ratee') {
      return `
        <section class="h-carte h-carte-ratee">
          <span class="h-date">${dateDe(jour.texte)}</span>
          <h3>${jour.prevue.nom} · ratée</h3>
          <p>Une séance ratée, ça arrive. Deux d’affilée, c’est une habitude qui commence.</p>
        </section>`;
    }
    const type = enCours?.type ?? jour.prevue.id;
    return `
      <section class="h-carte h-aujourdhui">
        <span class="h-date">${enCours ? 'Séance en cours' : 'Aujourd’hui · prévue'}</span>
        <h3>${modeleDe(type).nom}</h3>
        <button type="button" class="bouton-suivant" data-action="commencer" data-type="${type}">${enCours ? 'Reprendre la séance' : 'Commencer la séance'}</button>
      </section>`;
  }

  function dessiner() {
    const cal = calendrier();
    racine.innerHTML = `
      <header class="entete"><h1 class="titre">Historique</h1></header>
      <p class="alerte" role="alert"></p>
      ${carteCalendrier(cal)}
      ${detail(cal)}`;
  }

  // ---------- La correction ----------

  function ouvrirEditeur(id, nom) {
    if (edition?.id === id && edition.nom === nom) {
      edition = null;
      return;
    }
    const exercice = exercicesDeLaSeance(seances.find((s) => s.id === id)).find((e) => e.nom === nom);
    edition = {
      id,
      nom,
      parSerie: !exercice.memePoids,
      // On travaille sur une copie : "Annuler" ne change rien.
      series: exercice.series.map(({ numero, poids, reps }) => ({ numero, poids, reps })),
    };
  }

  // Poids commun à toutes les séries (index -1) ou poids/reps d'une série.
  function changer(type, index, valeur) {
    if (index === -1) edition.series.forEach((serie) => { serie.poids = valeur; });
    else edition.series[index][type] = valeur;
  }

  function regler(type, index, sens) {
    const serie = edition.series[Math.max(0, index)];
    const pas = type === 'poids' ? palierPour(trouverExercice(edition.nom), reglages) : 1;
    changer(type, index, Math.min(999, Math.max(0, arrondir(serie[type] + sens * pas))));
    // On met à jour le chiffre sans redessiner l'écran.
    const champ = trouver(`[data-champ="${type}"][data-index="${index}"]`);
    champ.value = formaterNombre(edition.series[Math.max(0, index)][type]);
  }

  async function enregistrerCorrection() {
    const seance = seances.find((s) => s.id === edition.id);
    await modifierSeance(appliquerCorrection(seance, edition.nom, edition.series));
    edition = null;
    await charger();
    if (estActuel()) dessiner();
  }

  async function supprimer(id) {
    const seance = seances.find((s) => s.id === id);
    const reponse = await demander({
      titre: 'Supprimer la séance ?',
      texte: `${modeleDe(seance.type).nom}, ${dateDe(seance.date).toLowerCase()}. C’est définitif.`,
      choix: [
        { libelle: 'Annuler', valeur: null, genre: 'principal' },
        { libelle: 'Oui, supprimer', valeur: 'supprimer' },
      ],
    });
    if (reponse !== 'supprimer' || !estActuel()) return;
    await supprimerSeance(id);
    edition = null;
    await charger();
    if (!estActuel()) return;
    // Le jour reste affiché s'il a encore quelque chose à montrer.
    const cal = calendrier();
    if (cal.jours.find((j) => j.texte === choisi)?.etat === 'repos') choisi = jourParDefaut(cal);
    dessiner();
  }

  // ---------- Les appuis ----------

  racine.addEventListener('click', (evenement) => {
    const jour = evenement.target.closest('[data-jour]');
    if (jour) {
      choisi = jour.dataset.jour;
      edition = null;
      dessiner();
      return;
    }
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
    const { action } = bouton.dataset;

    if (action === 'mois') {
      const cible = new Date(annee, mois + Number(bouton.dataset.sens), 1);
      annee = cible.getFullYear();
      mois = cible.getMonth();
      edition = null;
      choisi = jourParDefaut(calendrier());
      dessiner();
    }
    if (action === 'corriger') {
      ouvrirEditeur(bouton.dataset.seance, bouton.dataset.nom);
      dessiner();
    }
    if (action === 'regler') {
      regler(bouton.dataset.type, Number(bouton.dataset.index), Number(bouton.dataset.sens));
    }
    if (action === 'par-serie') {
      edition.parSerie = true;
      dessiner();
    }
    if (action === 'annuler') {
      edition = null;
      dessiner();
    }
    if (action === 'enregistrer') {
      bouton.disabled = true;
      enregistrerCorrection().catch((erreur) => {
        bouton.disabled = false;
        signaler(erreur);
      });
    }
    if (action === 'supprimer') supprimer(bouton.dataset.seance).catch(signaler);
    if (action === 'commencer') demarrerSeance(bouton.dataset.type).catch(signaler);
  });

  // Saisie au clavier, comme pendant la séance.
  racine.addEventListener('input', (evenement) => {
    const champ = evenement.target;
    if (!champ.dataset.champ || !edition) return;
    const estPoids = champ.dataset.champ === 'poids';
    const propre = champ.value.replace(estPoids ? /[^0-9.,]/g : /[^0-9]/g, '');
    if (propre !== champ.value) champ.value = propre;
    const nombre = lireNombre(propre);
    if (nombre !== null) changer(champ.dataset.champ, Number(champ.dataset.index), nombre);
  });

  racine.addEventListener('focusin', (evenement) => {
    const champ = evenement.target;
    if (champ.tagName === 'INPUT') setTimeout(() => champ.setSelectionRange(0, champ.value.length), 0);
  });

  racine.addEventListener('focusout', (evenement) => {
    const champ = evenement.target;
    if (champ.tagName !== 'INPUT' || !edition) return;
    // Un champ laissé vide reprend sa valeur.
    const serie = edition.series[Math.max(0, Number(champ.dataset.index))];
    champ.value = formaterNombre(serie[champ.dataset.champ]);
    setTimeout(() => window.scrollTo(0, 0), 0);
  });

  racine.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Enter' && evenement.target.tagName === 'INPUT') evenement.target.blur();
  });

  await charger();
  if (!estActuel()) return null;
  choisi = jourParDefaut(calendrier());
  dessiner();
  return null;
}
