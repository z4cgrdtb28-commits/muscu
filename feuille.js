// La petite fenêtre qui monte du bas pour demander un choix.
let fermerCourante = null;

export function fermerFeuille() {
  fermerCourante?.(null);
}

// Renvoie la valeur du bouton touché, ou null si on ferme sans choisir.
// genre : 'principal' (bouton blanc), sinon bouton discret.
export function demander({ titre, texte = '', choix }) {
  fermerFeuille();
  return new Promise((repondre) => {
    const voile = document.createElement('div');
    voile.className = 'voile';
    voile.innerHTML = `
      <div class="feuille" role="dialog" aria-modal="true" aria-label="${titre}">
        <h2>${titre}</h2>
        ${texte ? `<p>${texte}</p>` : ''}
        ${choix.map((c, i) => `<button type="button" class="choix ${c.genre ?? ''}" data-choix="${i}">${c.libelle}</button>`).join('')}
      </div>`;

    const fermer = (valeur) => {
      fermerCourante = null;
      voile.remove();
      repondre(valeur);
    };
    fermerCourante = fermer;

    voile.addEventListener('click', (evenement) => {
      if (evenement.target === voile) fermer(null);
      const bouton = evenement.target.closest('[data-choix]');
      if (bouton) fermer(choix[Number(bouton.dataset.choix)].valeur);
    });

    document.getElementById('app').append(voile);
  });
}
