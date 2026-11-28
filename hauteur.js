// CORRECTION POUR L'IPHONE.
// Appli installée, certains iOS annoncent une hauteur trop petite : il manque
// à peu près la zone de l'heure, et il reste une bande vide sous le menu
// (constaté sur iPhone 17 Pro, iOS 26.7.1). Dans ce cas, et seulement
// dans ce cas, on impose la vraie hauteur de l'écran.

// La zone de l'heure fait au plus une soixantaine de points. Un écart plus
// grand a une autre cause (clavier, navigateur) : on n'y touche pas.
const ECART_MAXIMUM = 80;

function corriger() {
  const racine = document.documentElement;
  // "navigator.standalone" n'existe que sur iPhone, pour une appli installée.
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  if (navigator.standalone !== true || !portrait) {
    racine.classList.remove('hauteur-corrigee');
    return;
  }
  const manque = window.screen.height - window.innerHeight;
  if (manque > 0 && manque <= ECART_MAXIMUM) {
    racine.style.setProperty('--hauteur-app', `${window.screen.height}px`);
    racine.classList.add('hauteur-corrigee');
  }
  // On ne retire pas la correction ensuite, pour éviter que l'écran saute.
}

export function surveillerHauteur() {
  corriger();
  window.addEventListener('resize', corriger);
  window.addEventListener('pageshow', corriger);
}

// Une ligne de mesures, affichée en bas des Réglages (provisoire).
export function mesuresAffichage() {
  const sonde = document.createElement('div');
  sonde.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
  document.body.append(sonde);
  const style = getComputedStyle(sonde);
  const haut = Math.round(parseFloat(style.paddingTop));
  const bas = Math.round(parseFloat(style.paddingBottom));
  sonde.remove();
  const appli = Math.round(document.getElementById('app').getBoundingClientRect().height);
  const corrige = document.documentElement.classList.contains('hauteur-corrigee');
  return `écran ${window.screen.height} · fenêtre ${window.innerHeight} · appli ${appli} · marges ${haut}/${bas} · correction ${corrige ? 'oui' : 'non'}`;
}
