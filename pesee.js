// LA CARTE DE PESÉE (Accueil) ET LE RAPPEL D'EXPORT (Progrès).
// Elle apparaît à partir du 1er du mois, jusqu'à ce que le poids soit saisi.
import { enregistrerPesee, enregistrerReglages } from './base-de-donnees.js';
import { creerFichierSauvegarde, partagerOuTelecharger } from './sauvegarde.js';
import { arrondir, formaterNombre, lireNombre, dateLocale } from './formats.js';

// "saisie" : pas encore de pesée ce mois-ci.
// "rappel" : pesée faite, mais aucun export depuis le début du mois.
export function etatPesee(date, pesees, reglages) {
  const mois = dateLocale(date).slice(0, 7);
  if (!pesees.some((p) => p.date.startsWith(mois))) return 'saisie';
  if (!reglages.derniereSauvegarde || reglages.derniereSauvegarde < `${mois}-01`) return 'rappel';
  return null;
}


const dessinerCarte = (place, titre, contenu) => {
  place.innerHTML = `<section class="a-pesee a-entre" aria-label="${titre}">${contenu}</section>`;
};

// Sur l'Accueil : la saisie du poids. "pesees" est la liste affichée.
export function installerPesee(place, { pesees, reglages }) {
  let kg = pesees.at(-1)?.kg ?? 70;
  const carte = (contenu) => dessinerCarte(place, 'Pesée du mois', contenu);

  function montrerSaisie() {
    carte(`
      <div class="a-pesee-titre"><h2>Pesée du mois</h2><span>à jeun, le matin</span></div>
      <div class="a-pesee-saisie">
        <button type="button" data-pesee="moins" aria-label="Moins 0,5 kg">−</button>
        <label><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="5" aria-label="Ton poids en kg" value="${formaterNombre(kg)}"><span>kg</span></label>
        <button type="button" data-pesee="plus" aria-label="Plus 0,5 kg">+</button>
        <button type="button" class="a-ok" data-pesee="ok">OK</button>
      </div>
      <p class="a-pesee-message" role="alert"></p>`);
  }

  const message = (texte) => {
    const zone = place.querySelector('.a-pesee-message');
    if (zone) zone.textContent = texte;
  };

  async function valider() {
    if (kg === null || kg < 20 || kg > 300) {
      message('Saisis un poids entre 20 et 300 kg.');
      return;
    }
    const pesee = { date: dateLocale(new Date()), kg };
    await enregistrerPesee(pesee);
    pesees.push(pesee);
    carte(`<p role="status"><strong>${formaterNombre(kg)} kg enregistré.</strong> Prochaine pesée le 1er du mois prochain.</p>`);
  }

  const echec = (erreur) => {
    console.error(erreur);
    message('Ça n’a pas marché. Réessaie.');
  };

  place.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-pesee]');
    if (!bouton) return;
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
    const action = bouton.dataset.pesee;
    if (action === 'moins' || action === 'plus') {
      kg = arrondir(Math.min(300, Math.max(20, (kg ?? 70) + (action === 'plus' ? 0.5 : -0.5))));
      place.querySelector('input').value = formaterNombre(kg);
    }
    if (action === 'ok') {
      bouton.disabled = true;
      valider().catch(echec).finally(() => { bouton.disabled = false; });
    }
  });

  place.addEventListener('input', (evenement) => {
    const propre = evenement.target.value.replace(/[^0-9.,]/g, '');
    if (propre !== evenement.target.value) evenement.target.value = propre;
    kg = lireNombre(propre);
  });

  place.addEventListener('focusin', (evenement) => {
    const champ = evenement.target;
    if (champ.tagName === 'INPUT') setTimeout(() => champ.setSelectionRange(0, champ.value.length), 0);
  });

  place.addEventListener('focusout', (evenement) => {
    if (evenement.target.tagName === 'INPUT') setTimeout(() => window.scrollTo(0, 0), 0);
  });

  place.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Enter' && evenement.target.tagName === 'INPUT') evenement.target.blur();
  });

  if (etatPesee(new Date(), pesees, reglages) === 'saisie') montrerSaisie();
}

// Sur l'écran Progrès : le rappel d'export, une fois la pesée du mois faite.
export function installerRappelExport(place, { seances, pesees, reglages }) {
  if (etatPesee(new Date(), pesees, reglages) !== 'rappel') return;
  const carte = (contenu) => dessinerCarte(place, 'Sauvegarde', contenu);

  async function exporter() {
    const maintenant = new Date();
    // Fabriqué tout de suite : l'iPhone n'ouvre le menu de partage que juste après l'appui.
    const fichier = creerFichierSauvegarde({ seances, pesees, reglages }, maintenant);
    if (await partagerOuTelecharger(fichier) === 'annule') return;
    reglages.derniereSauvegarde = dateLocale(maintenant);
    await enregistrerReglages(reglages);
    carte('<p role="status"><strong>Sauvegarde créée.</strong> Vérifie qu’elle est bien rangée dans Fichiers.</p>');
  }

  carte('<p>Pense à sauvegarder tes données.</p><button type="button" class="a-exporter" data-pesee="exporter">Exporter mes données</button><p class="a-pesee-message" role="alert"></p>');
  place.addEventListener('click', (evenement) => {
    if (!evenement.target.closest('[data-pesee="exporter"]')) return;
    exporter().catch((erreur) => {
      console.error(erreur);
      const zone = place.querySelector('.a-pesee-message');
      if (zone) zone.textContent = 'Ça n’a pas marché. Réessaie.';
    });
  });
}
