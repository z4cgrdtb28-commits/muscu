// L'ÉCRAN D'ACCUEIL. Tout est calculé à partir de tes données.
// De haut en bas : bonjour, ma semaine, phrase du jour, séance, objectif et poids.
import { PROGRAMME } from './programme.js';
import { MATERIELS, ICONE_PERSONNE, icone } from './icones.js';
import { listerSeances, listerPesees, lireSeanceEnCours } from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { demarrerSeance } from './demarrer-seance.js';
import {
  indexPhrase, seanceAAfficher, dureeEstimee, bilanDuMois, objectifDuJour, resumePoids,
} from './calculs-accueil.js';
import {
  joursDeLaSemaine, serieEnCours, chiffresDeLaSemaine, apercuExercices,
} from './calculs-semaine.js';
import { illustrationSeance } from './dessins.js';
import { PHRASES } from './phrases.js';
import { formaterDateLongue, formaterDureeSeance, dateLocale, echapper } from './formats.js';

const ICONE_CALENDRIER = 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4';
const ICONE_CIBLE = 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0';
const ICONE_BALANCE = 'M4 20h16l-2-12H6zM9 8a3 3 0 0 1 6 0';
const ICONE_FLAMME = 'M12 3c1 4 5 5.500 5 10a5 5 0 0 1 -10 0c0-2 1-3.500 2-4.500c0 2 1 3 2 3c0-3-1-5 1-8.500z';
const ICONE_COCHE = 'M20 6L9 17l-5-5';
const ICONE_CHEVRON = 'M9 6l6 6-6 6';

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const pluriel = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

// ---------- 1. Bonjour ----------

function entete(reglages, date) {
  const initiale = reglages.prenom
    ? echapper([...reglages.prenom][0].toLocaleUpperCase('fr-FR'))
    : icone(ICONE_PERSONNE, 22);
  return `
    <header class="a-entete">
      <div class="a-bonjour">
        <span class="a-date">${majuscule(formaterDateLongue(date))}</span>
        <h1>Salut${reglages.prenom ? ` <span>${echapper(reglages.prenom)}</span>` : ''}</h1>
      </div>
      <a class="a-rond bouton-programme" href="#programme" aria-label="Voir le programme">${icone(ICONE_CALENDRIER, 20)}</a>
      <a class="a-rond rond-profil" href="#reglages" aria-label="Ouvrir les réglages">${initiale}</a>
    </header>`;
}

// ---------- 2. Ma semaine ----------

// La phrase affichée quand on touche un jour.
function detailDuJour(jour) {
  const nom = jour.estAujourdhui
    ? 'Aujourd’hui'
    : majuscule(jour.date.toLocaleDateString('fr-FR', { weekday: 'long' })) + ` ${jour.date.getDate()}`;
  if (jour.etat === 'faite') {
    return jour.faites.map((s) => {
      const modele = PROGRAMME.find((p) => p.id === s.type);
      return `<strong style="color: ${modele.couleur}">${modele.nom}</strong> · faite en ${formaterDureeSeance(s.fin - s.debut)} · ${pluriel(s.series.length, 'série')}`;
    }).reduce((texte, ligne) => `${texte}<br>${ligne}`);
  }
  if (jour.etat === 'ratee') return `${nom} : ${jour.prevue.nom}, séance ratée`;
  if (jour.etat === 'prevue') {
    return `${nom} : <strong style="color: ${jour.prevue.couleur}">${jour.prevue.nom}</strong> ${jour.estAujourdhui ? 'à faire' : 'prévue'}`;
  }
  return `${nom} : repos`;
}

function pastilleJour(jour, index) {
  const lettre = 'LMMJVSD'[index];
  // Couleur de la séance faite, sinon de la séance prévue ce jour-là.
  const modele = jour.faites.length
    ? PROGRAMME.find((p) => p.id === jour.faites.at(-1).type)
    : jour.prevue;
  const nomJour = jour.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
  return `
    <button type="button" class="a-jour ${jour.etat}${jour.estAujourdhui ? ' aujourdhui' : ''}" data-jour="${index}" aria-pressed="${jour.estAujourdhui}" aria-label="${nomJour}" style="--jour: ${modele?.couleur ?? '#8D91A0'}">
      <span class="a-lettre">${lettre}</span>
      <span class="a-pastille">${jour.etat === 'faite' ? icone(ICONE_COCHE, 18, 3) : ''}</span>
    </button>`;
}

function carteSemaine(jours, chiffres, serie, mois) {
  const part = Math.min(1, chiffres.seances / chiffres.objectif);
  const tour = 264; // longueur du cercle de rayon 42
  const texteSerie = serie > 0
    ? `Série : ${pluriel(serie, 'séance')} sans en rater`
    : 'Ta série démarre à la prochaine séance';
  return `
    <section class="a-bloc a-semaine" aria-label="Ma semaine">
      <div class="a-resume">
        <div class="a-anneau">
          <svg aria-hidden="true" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" class="piste"/>
            ${part > 0 ? `<circle cx="50" cy="50" r="42" class="rempli" stroke-dasharray="${tour}" style="stroke-dashoffset: ${tour * (1 - part)}; --tour: ${tour}"/>` : ''}
          </svg>
          <span><strong>${Math.round(part * 100)}%</strong><small>objectif</small></span>
        </div>
        <div class="a-resume-texte">
          <span class="a-surtitre">CETTE SEMAINE</span>
          <span class="a-compte">${chiffres.seances} / ${chiffres.objectif} <small>séances</small></span>
          <span class="a-serie">${icone(ICONE_FLAMME, 16)}${texteSerie}</span>
        </div>
      </div>

      <div class="a-jours">${jours.map(pastilleJour).join('')}</div>
      <p class="a-detail" role="status">${detailDuJour(jours.find((j) => j.estAujourdhui))}</p>

      <div class="a-chiffres">
        <div><strong>${chiffres.volume}</strong><span>Volume</span></div>
        <div><strong>${chiffres.temps}</strong><span>Temps</span></div>
        <div><strong>${chiffres.records}</strong><span>${chiffres.records > 1 ? 'Records' : 'Record'}</span></div>
        <a class="a-mois carte-mois" href="#historique" aria-label="${mois.titre} : ${mois.faites} sur ${mois.prevues}">
          <strong>${mois.faites}/${mois.prevues}</strong>
          <span>${mois.nomCourt}${icone(ICONE_CHEVRON, 11, 2.5)}</span>
        </a>
      </div>
    </section>`;
}

// ---------- 3. Phrase du jour ----------

function cartePhrase(index) {
  const [phrase, dessin] = PHRASES[index];
  return `
    <button type="button" class="a-phrase carte-phrase" aria-label="Phrase du jour : ${phrase} Touche pour voir la suivante">
      <svg aria-hidden="true" viewBox="0 0 160 104" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="${dessin}"/></svg>
      <span class="a-phrase-haut">
        <span>PHRASE DU JOUR</span>
        <span class="points">${PHRASES.map((_, i) => `<span class="${i === index ? 'actif' : ''}"></span>`).join('')}</span>
      </span>
      <span class="phrase">${phrase}</span>
    </button>`;
}

// ---------- 4. La séance et ses exercices ----------

function ligneExercice(exercice, index) {
  const materiel = MATERIELS[exercice.materiel];
  return `
    <li>
      <button type="button" class="a-exercice" data-exercice="${index}" aria-expanded="false">
        <span class="a-tuile">${icone(materiel.trace, 20, 1.8)}</span>
        <span class="a-exercice-nom">${exercice.nom}<small>${exercice.series} × ${exercice.reps} reps</small></span>
        <span class="a-chevron">${icone(ICONE_CHEVRON, 18)}</span>
      </button>
      <dl class="a-exercice-detail" hidden>
        <div><dt>Dernière fois</dt><dd>${exercice.derniere}</dd></div>
        <div class="prevu"><dt>Proposé</dt><dd>${exercice.prochaine}</dd></div>
      </dl>
    </li>`;
}

function blocSeance({ modele, etiquette }, duree, exercices) {
  return `
    <section class="a-bloc a-section" aria-label="${etiquette}">
      <div class="a-titre-section">
        <h2 class="seance-etiquette">${etiquette}</h2>
        <a href="#programme">Voir tout${icone(ICONE_CHEVRON, 14)}</a>
      </div>
      <div class="a-seance">
        <button type="button" class="a-affiche carte-seance" data-seance="${modele.id}" aria-label="GO : ${etiquette}, ${modele.nom}">
          ${illustrationSeance(modele.id)}
          <span class="a-voile"></span>
          <span class="a-affiche-texte">
            <span class="seance-titre">${modele.nom}</span>
            <span class="a-muscles">${modele.muscles}</span>
            <span class="a-meta">${modele.exercices.length} exercices · ${duree}</span>
          </span>
          <span class="a-go" aria-hidden="true">GO</span>
        </button>
        <ul class="a-exercices">${exercices.map(ligneExercice).join('')}</ul>
      </div>
    </section>`;
}

// ---------- 5. Objectif et poids du corps ----------

function carteObjectif(modele, objectif) {
  return `
    <button type="button" class="petite-carte carte-objectif" data-seance="${modele.id}" aria-label="Objectif du jour : ${objectif.valeur} ${objectif.complement}">
      <span class="petite-titre"><span>Objectif du jour</span><span class="couleur-seance">${icone(ICONE_CIBLE, 18)}</span></span>
      <span class="pastille-derniere">${objectif.derniere}</span>
      <span class="petite-bas">
        <span class="grand">${objectif.valeur}</span>
        <span class="petit">${objectif.complement}</span>
      </span>
    </button>`;
}

// La petite courbe des dernières pesées.
function courbePoids(valeurs) {
  const debut = '<svg aria-hidden="true" width="100%" height="28" viewBox="0 0 120 28" preserveAspectRatio="none" fill="none">';
  if (valeurs.length < 2) {
    return `${debut}<path d="M2 14H118" stroke="#8D91A0" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 7"/></svg>`;
  }
  const min = Math.min(...valeurs);
  const ecart = Math.max(...valeurs) - min;
  const points = valeurs.map((v, i) => {
    const x = 2 + (i * 116) / (valeurs.length - 1);
    const y = ecart ? 22 - ((v - min) / ecart) * 16 : 14;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `${debut}<path class="courbe" d="${points.join(' ')}" stroke="#EDEEF2" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function cartePoidsDuCorps({ valeur, texte, courbe }) {
  return `
    <a class="petite-carte carte-poids" href="#progres">
      <span class="petite-titre"><span>Poids du corps</span>${icone(ICONE_BALANCE, 18)}</span>
      ${courbePoids(courbe)}
      <span class="petite-bas">
        <span class="grand">${valeur}</span>
        <span class="petit">${texte}</span>
      </span>
    </a>`;
}

// ---------- L'écran ----------

export async function afficherAccueil(ecran, parametre, estActuel) {
  const [reglages, seances, pesees, enCours] = await Promise.all([
    lireReglages(), listerSeances(), listerPesees(), lireSeanceEnCours(),
  ]);
  if (!estActuel()) return null;

  const maintenant = new Date();
  const aAfficher = seanceAAfficher(maintenant, seances, enCours);
  const { modele } = aAfficher;
  const jours = joursDeLaSemaine(maintenant, seances);
  let phrase = indexPhrase(maintenant, PHRASES.length);

  // La couleur de l'Accueil est celle de la séance montrée.
  ecran.innerHTML = `
    <div class="accueil" style="--couleur: ${modele.couleur}; --teinte: ${modele.teinte}">
      ${entete(reglages, maintenant)}
      <p class="message" role="alert"></p>
      ${carteSemaine(jours, chiffresDeLaSemaine(maintenant, seances), serieEnCours(maintenant, seances), bilanDuMois(maintenant, seances))}
      <div class="a-bloc place-phrase">${cartePhrase(phrase)}</div>
      ${blocSeance(aAfficher, dureeEstimee(modele, seances), apercuExercices(modele, seances, reglages))}
      <div class="a-bloc deux-cartes">
        ${carteObjectif(modele, objectifDuJour(modele, seances, reglages))}
        ${cartePoidsDuCorps(resumePoids(pesees))}
      </div>
    </div>`;

  const racine = ecran.firstElementChild;
  racine.addEventListener('click', (evenement) => {
    // Toucher la phrase montre la suivante (elle revient à celle du jour ensuite).
    if (evenement.target.closest('.carte-phrase')) {
      phrase = (phrase + 1) % PHRASES.length;
      const place = racine.querySelector('.place-phrase');
      place.innerHTML = cartePhrase(phrase);
      place.firstElementChild.classList.add('nouvelle');
      return;
    }

    // Toucher un jour affiche ce qui s'y est passé.
    const jour = evenement.target.closest('[data-jour]');
    if (jour) {
      racine.querySelectorAll('[data-jour]').forEach((b) => b.setAttribute('aria-pressed', b === jour));
      racine.querySelector('.a-detail').innerHTML = detailDuJour(jours[Number(jour.dataset.jour)]);
      return;
    }

    // Toucher un exercice l'ouvre (un seul à la fois).
    const exercice = evenement.target.closest('[data-exercice]');
    if (exercice) {
      const ouvrir = exercice.getAttribute('aria-expanded') !== 'true';
      racine.querySelectorAll('[data-exercice]').forEach((b) => {
        const celui = b === exercice && ouvrir;
        b.setAttribute('aria-expanded', celui);
        b.nextElementSibling.hidden = !celui;
      });
      return;
    }

    const bouton = evenement.target.closest('[data-seance]');
    if (bouton) {
      demarrerSeance(bouton.dataset.seance).catch((erreur) => {
        console.error(erreur);
        racine.querySelector('.message').textContent = 'Impossible d’accéder à l’enregistrement du téléphone.';
      });
    }
  });

  // L'iPhone garde l'appli ouverte : au changement de jour, on redessine.
  const jourAffiche = dateLocale(maintenant);
  const auRetour = () => {
    if (document.visibilityState === 'visible' && dateLocale(new Date()) !== jourAffiche) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };
  document.addEventListener('visibilitychange', auRetour);
  return () => document.removeEventListener('visibilitychange', auRetour);
}
