// LE PASSAGE D'UN ÉCRAN À L'AUTRE, en douceur.

const ORDRE = ['accueil', 'programme', 'historique', 'progres'];

// De quel côté le nouvel écran doit-il arriver ?
export function sensDuPassage(ancien, nouveau) {
  const ongletAncien = ORDRE.indexOf(ancien);
  const ongletNouveau = ORDRE.indexOf(nouveau);
  if (ongletAncien >= 0 && ongletNouveau >= 0) return ongletNouveau > ongletAncien ? 'gauche' : 'droite';
  if (ongletAncien >= 0) return 'monte'; // on ouvre un écran plein écran
  if (ongletNouveau >= 0) return 'descend'; // on le referme
  return 'gauche';
}

// Affiche le nouvel écran avec une animation. "dessiner" construit l'écran.
export async function passerA(sens, dessiner) {
  const sansAnimation = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.visibilityState !== 'visible';
  if (!sens || sansAnimation) {
    await dessiner(null);
    return;
  }
  if (!document.startViewTransition) {
    await dessiner(`entre-${sens}`);
    return;
  }
  document.documentElement.dataset.sens = sens;
  const transition = document.startViewTransition(() => dessiner(null));
  // Sécurité : si le téléphone n'anime pas, on abandonne l'animation
  // pour que l'écran ne reste jamais figé.
  const secours = setTimeout(() => transition.skipTransition(), 1200);
  // Une animation interrompue (appui rapide) n'est pas une erreur.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => clearTimeout(secours));
  await transition.updateCallbackDone.catch((erreur) => console.error(erreur));
}
