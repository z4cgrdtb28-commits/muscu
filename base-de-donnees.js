// L'ENREGISTREMENT SUR LE TÉLÉPHONE (IndexedDB).
// Deux "tiroirs" :
//   - seances : les séances terminées, chacune avec ses séries ;
//   - divers  : la séance en cours, sauvegardée à chaque appui.
const NOM = 'muscu';
const VERSION_BASE = 1;
const CLE_EN_COURS = 'seanceEnCours';

let connexion = null;

function ouvrir() {
  connexion ??= new Promise((reussir, echouer) => {
    const demande = indexedDB.open(NOM, VERSION_BASE);
    demande.onupgradeneeded = () => {
      const base = demande.result;
      if (!base.objectStoreNames.contains('seances')) base.createObjectStore('seances', { keyPath: 'id' });
      if (!base.objectStoreNames.contains('divers')) base.createObjectStore('divers', { keyPath: 'cle' });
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

// Exécute une opération, et attend qu'elle soit VRAIMENT écrite.
async function operation(tiroirs, mode, travail) {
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
