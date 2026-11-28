// Petites mises en forme à la française.

// Évite les nombres du genre 22.000000000000004.
export const arrondir = (nombre) => Math.round(nombre * 100) / 100;

// 62.5 donne "62,5".
export const formaterNombre = (nombre) => String(nombre).replace('.', ',');

// "62,5" ou "62.5" donne 62.5. Renvoie null si ce n'est pas un nombre.
export function lireNombre(texte) {
  const nombre = Number.parseFloat(texte.replace(',', '.'));
  return Number.isFinite(nombre) && nombre >= 0 ? Math.min(999, arrondir(nombre)) : null;
}

// Durée d'une séance : "45 min" ou "1 h 12".
export function formaterDureeSeance(millisecondes) {
  const minutes = Math.max(1, Math.round(millisecondes / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

// La date du téléphone, au format "2026-11-30".
export function dateLocale(date) {
  const deux = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

// "lundi 30 novembre" (et "mardi 1er décembre").
export function formaterDateLongue(date) {
  return date
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(/ 1 /, ' 1er ');
}
