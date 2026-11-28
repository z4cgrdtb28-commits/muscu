// LA SAUVEGARDE : fabriquer le fichier, l'envoyer, et le relire.
import { PROGRAMME } from './programme.js';
import { nettoyerReglages } from './reglages.js';
import { dateLocale, estUneDate } from './formats.js';

const FORMAT = 1; // à augmenter si la forme du fichier change un jour

export function creerFichierSauvegarde({ seances, pesees, reglages }, maintenant = new Date()) {
  const contenu = {
    application: 'muscu',
    format: FORMAT,
    exporteLe: maintenant.toISOString(),
    reglages,
    pesees,
    seances,
  };
  return new File(
    [JSON.stringify(contenu, null, 1)],
    `focus-sauvegarde-${dateLocale(maintenant)}.json`,
    { type: 'application/json' },
  );
}

function telecharger(fichier) {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = fichier.name;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 60_000);
}

// Sur iPhone : le menu de partage ("Enregistrer dans Fichiers").
// Ailleurs : un téléchargement classique.
// Renvoie "partage", "telecharge" ou "annule".
export async function partagerOuTelecharger(fichier) {
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return 'partage';
    } catch (erreur) {
      if (erreur.name === 'AbortError') return 'annule';
      console.error(erreur);
    }
  }
  telecharger(fichier);
  return 'telecharge';
}

// ---------- Vérification d'un fichier avant de l'importer ----------

const estNombre = (n, minimum, maximum) => Number.isFinite(n) && n >= minimum && n <= maximum;
const TYPES = PROGRAMME.map((seance) => seance.id);

const serieValide = (s) => typeof s?.exercice === 'string' && s.exercice.length > 0
  && Number.isInteger(s.numero) && s.numero >= 1
  && estNombre(s.poids, 0, 999)
  && Number.isInteger(s.reps) && estNombre(s.reps, 0, 999)
  && typeof s.corrigee === 'boolean';

const seanceValide = (s) => typeof s?.id === 'string' && s.id.length > 0
  && estUneDate(s.date)
  && TYPES.includes(s.type)
  && estNombre(s.debut, 0, 1e14) && estNombre(s.fin, s.debut, 1e14)
  && Array.isArray(s.series) && s.series.every(serieValide);

const peseeValide = (p) => estUneDate(p?.date) && estNombre(p.kg, 20, 300);

export function lireSauvegarde(texte) {
  let contenu;
  try {
    contenu = JSON.parse(texte);
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.');
  }
  if (contenu?.application !== 'muscu') {
    throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.');
  }
  if (contenu.format !== FORMAT) {
    throw new Error('Cette sauvegarde vient d’une autre version de l’appli. Mets l’appli à jour.');
  }
  const { seances, pesees } = contenu;
  if (!Array.isArray(seances) || !seances.every(seanceValide)
    || !Array.isArray(pesees) || !pesees.every(peseeValide)) {
    throw new Error('Ce fichier de sauvegarde est abîmé. Rien n’a été modifié.');
  }
  return { seances, pesees, reglages: nettoyerReglages(contenu.reglages) };
}
