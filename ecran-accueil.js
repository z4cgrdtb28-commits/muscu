// L'ÉCRAN D'ACCUEIL. Tout est calculé à partir de tes données.
// Règle : peu de texte, écrit gros, et l'important en premier.
// De haut en bas : bonjour, phrase, séance, objectif, semaine, poids, exercices.
import { PROGRAMME } from './programme.js';
import { ICONE_PERSONNE, icone } from './icones.js';
import { listerSeances, listerPesees, lireSeanceEnCours } from './base-de-donnees.js';
import { lireReglages } from './reglages.js';
import { demarrerSeance } from './demarrer-seance.js';
import {
  indexPhrase, seanceAAfficher, dureeEstimee, bilanDuMois, objectifDuJour, resumePoids,
} from './calculs-accueil.js';
import { joursDeLaSemaine, serieEnCours, apercuExercices } from './calculs-semaine.js';
import { PHRASES } from './phrases.js';
import { formaterDateLongue, formaterDureeSeance, dateLocale, echapper } from './formats.js';

const ICONE_CALENDRIER = 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4';
const ICONE_FLAMME = 'M12 3c1 4 5 5.500 5 10a5 5 0 0 1 -10 0c0-2 1-3.500 2-4.500c0 2 1 3 2 3c0-3-1-5 1-8.500z';
const ICONE_COCHE = 'M20 6L9 17l-5-5';
const ICONE_CHEVRON = 'M9 6l6 6-6 6';

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

// ---------- Bonjour ----------

function entete(reglages, date) {
  const initiale = reglages.prenom
    ? echapper([...reglages.prenom][0].toLocaleUpperCase('fr-FR'))
    : icone(ICONE_PERSONNE, 24);
  return `
    <header class="a-entete">
      <div class="a-bonjour">
        <span class="a-date">${majuscule(formaterDateLongue(date))}</span>
        <h1>Salut${reglages.prenom ? ` <span>${echapper(reglages.prenom)}</span>` : ''}</h1>
      </div>
      <a class="a-rond bouton-programme" href="#programme" aria-label="Voir le programme">${icone(ICONE_CALENDRIER, 22)}</a>
      <a class="a-rond rond-profil" href="#reglages" aria-label="Ouvrir les réglages">${initiale}</a>
    </header>`;
}

// ---------- La séance (la carte la plus importante) ----------

function carteSeance({ modele, etiquette }, duree) {
  return `
    <button type="button" class="a-bloc a-seance carte-seance" data-seance="${modele.id}" aria-label="GO : ${etiquette}, ${modele.nom}">
      <span class="seance-etiquette">${etiquette}</span>
      <span class="seance-titre">${modele.nom}</span>
      <span class="a-seance-bas">
        <span class="a-muscles">${modele.muscles.replaceAll(' · ', '<br>')}</span>
        <span class="a-duree">${duree}</span>
      </span>
      <span class="a-go" aria-hidden="true">GO</span>
    </button>`;
}

// ---------- Objectif du jour ----------

function carteObjectif(modele, objectif) {
  return `
    <button type="button" class="a-bloc a-carte a-ligne carte-objectif" data-seance="${modele.id}" aria-label="Objectif du jour : ${objectif.valeur} ${objectif.complement}">
      <span class="a-ligne-texte">
        <span class="a-titre">Objectif</span>
        <span class="a-sous-titre">${objectif.derniere}</span>
      </span>
      <span class="a-ligne-valeur">
        <strong class="en-couleur">${objectif.valeur}</strong>
        <span>${objectif.complement}</span>
      </span>
    </button>`;
}

// ---------- Ma semaine ----------

// La phrase affichée seulement quand on touche un jour.
function detailDuJour(jour) {
  const nom = jour.estAujourdhui
    ? 'Aujourd’hui'
    : `${majuscule(jour.date.toLocaleDateString('fr-FR', { weekday: 'long' }))} ${jour.date.getDate()}`;
  if (jour.etat === 'faite') {
    return jour.faites.map((s) => {
      const modele = PROGRAMME.find((p) => p.id === s.type);
      return `<strong style="color: ${modele.couleur}">${modele.nom}</strong> faite en ${formaterDureeSeance(s.fin - s.debut)}`;
    }).join('<br>');
  }
  if (jour.etat === 'ratee') return `${nom} : ${jour.prevue.nom} ratée`;
  if (jour.etat === 'prevue') {
    return `${nom} : <strong style="color: ${jour.prevue.couleur}">${jour.prevue.nom}</strong>`;
  }
  return `${nom} : repos`;
}

function pastilleJour(jour, index) {
  // Couleur de la séance faite, sinon de la séance prévue ce jour-là.
  const modele = jour.faites.length
    ? PROGRAMME.find((p) => p.id === jour.faites.at(-1).type)
    : jour.prevue;
  const nomJour = jour.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
  return `
    <button type="button" class="a-jour ${jour.etat}${jour.estAujourdhui ? ' aujourdhui' : ''}" data-jour="${index}" aria-pressed="false" aria-label="${nomJour}" style="--jour: ${modele?.couleur ?? '#8D91A0'}">
      <span class="a-lettre">${'LMMJVSD'[index]}</span>
      <span class="a-pastille">${jour.etat === 'faite' ? icone(ICONE_COCHE, 22, 3.2) : ''}</span>
    </button>`;
}

function carteSemaine(jours, serie, mois) {
  const faites = jours.reduce((total, jour) => total + jour.faites.length, 0);
  return `
    <section class="a-bloc a-carte a-semaine" aria-label="Ma semaine">
      <div class="a-semaine-haut">
        <span class="a-ligne-texte">
          <span class="a-titre">Ma semaine</span>
          ${serie > 1 ? `<span class="a-serie">${icone(ICONE_FLAMME, 18, 2.2)}${serie} d’affilée</span>` : ''}
        </span>
        <span class="a-compte">${faites}<small>/${PROGRAMME.length}</small></span>
      </div>
      <div class="a-jours">${jours.map(pastilleJour).join('')}</div>
      <p class="a-detail" role="status"></p>
      <a class="a-mois carte-mois" href="#historique" aria-label="${mois.titre} : ${mois.faites} sur ${mois.prevues}">
        <span>${mois.titre}</span>
        <span><strong>${mois.faites} / ${mois.prevues}</strong>${icone(ICONE_CHEVRON, 18, 2.4)}</span>
      </a>
    </section>`;
}

// ---------- Poids du corps ----------

function cartePoids({ valeur, texte }) {
  return `
    <a class="a-bloc a-carte a-ligne carte-poids" href="#progres">
      <span class="a-ligne-texte">
        <span class="a-titre">Poids</span>
        <span class="a-sous-titre">${texte}</span>
      </span>
      <span class="a-ligne-valeur"><strong>${valeur}</strong></span>
    </a>`;
}

// ---------- Les exercices ----------

function ligneExercice(exercice, index, cEstAujourdhui) {
  return `
    <li>
      <button type="button" class="a-exercice" data-exercice="${index}" aria-expanded="false">
        <span class="a-numero">${index + 1}</span>
        <span class="a-exercice-nom">${exercice.nom}</span>
        <span class="a-series">${exercice.series} × ${exercice.reps}</span>
      </button>
      <dl class="a-exercice-detail" hidden>
        <div><dt>Dernière fois</dt><dd>${exercice.derniere}</dd></div>
        <div class="prevu"><dt>${cEstAujourdhui ? 'Aujourd’hui' : 'À faire'}</dt><dd>${exercice.prochaine}</dd></div>
      </dl>
    </li>`;
}

function carteExercices(exercices, cEstAujourdhui) {
  return `
    <section class="a-bloc a-carte a-exercices" aria-label="Les exercices">
      <h2 class="a-titre">Les exercices</h2>
      <ul>${exercices.map((e, i) => ligneExercice(e, i, cEstAujourdhui)).join('')}</ul>
    </section>`;
}

// ---------- L'écran ----------

export async function afficherAccueil(ecran, parametre, estActuel) {
  const [reglages, seances, pesees, enCours] = await Promise.all([
    lireReglages(), listerSeances(), listerPesees(), lireSeanceEnCours(),
  ]);
  if (!estActuel()) return null;

  const maintenant = new Date();
  const aAfficher = seanceAAfficher(maintenant, seances, enCours);
  const { modele, etiquette } = aAfficher;
  const jours = joursDeLaSemaine(maintenant, seances);

  // La couleur de l'Accueil est celle de la séance montrée.
  // Une seule phrase par jour : elle change toute seule le lendemain.
  ecran.innerHTML = `
    <div class="accueil" style="--couleur: ${modele.couleur}; --teinte: ${modele.teinte}">
      ${entete(reglages, maintenant)}
      <p class="message" role="alert"></p>
      <p class="a-bloc phrase">${PHRASES[indexPhrase(maintenant, PHRASES.length)]}</p>
      ${carteSeance(aAfficher, dureeEstimee(modele, seances))}
      ${carteObjectif(modele, objectifDuJour(modele, seances, reglages))}
      ${carteSemaine(jours, serieEnCours(maintenant, seances), bilanDuMois(maintenant, seances))}
      ${cartePoids(resumePoids(pesees))}
      ${carteExercices(apercuExercices(modele, seances, reglages), etiquette === 'Séance du jour')}
    </div>`;

  const racine = ecran.firstElementChild;
  racine.addEventListener('click', (evenement) => {
    // Toucher un jour affiche ce qui s'y est passé ; le retoucher le cache.
    const jour = evenement.target.closest('[data-jour]');
    if (jour) {
      const ouvrir = jour.getAttribute('aria-pressed') !== 'true';
      racine.querySelectorAll('[data-jour]').forEach((b) => b.setAttribute('aria-pressed', b === jour && ouvrir));
      racine.querySelector('.a-detail').innerHTML = ouvrir ? detailDuJour(jours[Number(jour.dataset.jour)]) : '';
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
