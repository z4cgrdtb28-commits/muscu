// L'ENREGISTREMENT SUR LE TÉLÉPHONE (IndexedDB).
// Trois "tiroirs" :
//   - seances : les séances terminées, chacune avec ses séries ;
//   - pesees  : une ligne par pesée (la date sert d'étiquette) ;
//   - divers  : la séance en cours et les réglages.
// Pour ajouter un tiroir : augmenter VERSION_BASE. Ne jamais en supprimer
// un ici, les données du téléphone seraient perdues.
const NOM = 'muscu';
const VERSION_BASE = 2;
const CLE_EN_COURS = 'seanceEnCours';
const CLE_REGLAGES = 'reglages';

let connexion = null;

function ouvrir() {
  connexion ??= new Promise((reussir, echouer) => {
    const demande = indexedDB.open(NOM, VERSION_BASE);
    demande.onupgradeneeded = () => {
      const base = demande.result;
      if (!base.objectStoreNames.contains('seances')) base.createObjectStore('seances', { keyPath: 'id' });
      if (!base.objectStoreNames.contains('divers')) base.createObjectStore('divers', { keyPath: 'cle' });
      if (!base.objectStoreNames.contains('pesees')) base.createObjectStore('pesees', { keyPath: 'date' });
    };
    demande.onsuccess = () => {
      const base = demande.result;
      // Si la connexion est fermée (mise à jour, iPhone), on la rouvrira.
      base.onversionchange = () => { base.close(); connexion = null; };
      base.onclose = () => { connexion = null; };
      reussir(base);
    };
    demande.onerror = () => { connexion = null; echouer(demande.error); };
  });
  return connexion;
}

// Ces erreurs signalent une connexion devenue inutilisable (cela peut
// arriver sur iPhone après une mise en veille).
const CONNEXION_PERDUE = ['InvalidStateError', 'UnknownError', 'TransactionInactiveError'];

// Exécute une opération. Si la connexion est perdue, on se reconnecte et on
// réessaie une fois : rien n'avait été écrit, l'opération est annulée en entier.
async function operation(tiroirs, mode, travail) {
  try {
    return await executer(tiroirs, mode, travail);
  } catch (erreur) {
    if (!CONNEXION_PERDUE.includes(erreur?.name)) throw erreur;
    connexion = null;
    return executer(tiroirs, mode, travail);
  }
}

// Une opération n'est terminée que lorsqu'elle est VRAIMENT écrite.
async function executer(tiroirs, mode, travail) {
  const base = await ouvrir();
  return new Promise((reussir, echouer) => {
    const transaction = base.transaction(tiroirs, mode);
    const demande = travail((nom) => transaction.objectStore(nom));
    transaction.oncomplete = () => reussir(demande?.result);
    transaction.onerror = () => echouer(transaction.error);
    transaction.onabort = () => echouer(transaction.error);
  });
}

export async function lireSeanceEnCours() {
  const ligne = await operation(['divers'], 'readonly', (tiroir) => tiroir('divers').get(CLE_EN_COURS));
  return ligne?.seance ?? null;
}

export function enregistrerSeanceEnCours(seance) {
  return operation(['divers'], 'readwrite', (tiroir) => {
    tiroir('divers').put({ cle: CLE_EN_COURS, seance });
  });
}

export function supprimerSeanceEnCours() {
  return operation(['divers'], 'readwrite', (tiroir) => {
    tiroir('divers').delete(CLE_EN_COURS);
  });
}

// Range la séance terminée ET vide la séance en cours, en une seule fois :
// si le téléphone s'éteint au milieu, rien n'est perdu ni compté deux fois.
export function terminerSeance(seanceTerminee) {
  return operation(['seances', 'divers'], 'readwrite', (tiroir) => {
    tiroir('seances').put(seanceTerminee);
    tiroir('divers').delete(CLE_EN_COURS);
  });
}

// Toutes les séances terminées, de la plus ancienne à la plus récente.
export async function listerSeances() {
  const seances = await operation(['seances'], 'readonly', (tiroir) => tiroir('seances').getAll());
  return seances.sort((a, b) => a.debut - b.debut);
}

// Remplace une séance déjà enregistrée (correction).
export function modifierSeance(seance) {
  return operation(['seances'], 'readwrite', (tiroir) => {
    tiroir('seances').put(seance);
  });
}

export function supprimerSeance(id) {
  return operation(['seances'], 'readwrite', (tiroir) => {
    tiroir('seances').delete(id);
  });
}

// Les pesées, de la plus ancienne à la plus récente.
export async function listerPesees() {
  const pesees = await operation(['pesees'], 'readonly', (tiroir) => tiroir('pesees').getAll());
  return pesees.sort((a, b) => a.date.localeCompare(b.date));
}

export function enregistrerPesee(pesee) {
  return operation(['pesees'], 'readwrite', (tiroir) => {
    tiroir('pesees').put(pesee);
  });
}

export async function lireReglagesBruts() {
  const ligne = await operation(['divers'], 'readonly', (tiroir) => tiroir('divers').get(CLE_REGLAGES));
  return ligne?.valeur ?? null;
}

export function enregistrerReglages(valeur) {
  return operation(['divers'], 'readwrite', (tiroir) => {
    tiroir('divers').put({ cle: CLE_REGLAGES, valeur });
  });
}

// Efface les séances (y compris celle en cours) et les pesées.
// Les réglages sont gardés.
export function effacerSeancesEtPesees() {
  return operation(['seances', 'pesees', 'divers'], 'readwrite', (tiroir) => {
    tiroir('seances').clear();
    tiroir('pesees').clear();
    tiroir('divers').delete(CLE_EN_COURS);
  });
}

// Import d'une sauvegarde : tout est remplacé EN UNE SEULE FOIS.
// En cas de problème, les anciennes données restent intactes.
export function remplacerDonnees({ seances, pesees, reglages }) {
  return operation(['seances', 'pesees', 'divers'], 'readwrite', (tiroir) => {
    tiroir('seances').clear();
    tiroir('pesees').clear();
    tiroir('divers').delete(CLE_EN_COURS);
    seances.forEach((seance) => tiroir('seances').put(seance));
    pesees.forEach((pesee) => tiroir('pesees').put(pesee));
    tiroir('divers').put({ cle: CLE_REGLAGES, valeur: reglages });
  });
}
