// LES ILLUSTRATIONS DE LA SÉANCE. Dessinées en code : elles prennent la
// couleur de la séance et marchent sans réseau.
//   - Pousser : athlète de face, barre à bout de bras au-dessus de la tête ;
//   - Tirer   : athlète de dos, en pleine traction.

// Recopie un dessin en miroir : on ne trace qu'une moitié du corps.
const miroir = (moitie) => `${moitie}<g transform="translate(360 0) scale(-1 1)">${moitie}</g>`;

function cadre(description, contenu) {
  return `
    <svg class="illustration" viewBox="0 0 360 210" preserveAspectRatio="xMidYMin slice" role="img" aria-label="${description}">
      <defs>
        <radialGradient id="halo" cx="50%" cy="42%" r="55%">
          <stop offset="0" stop-color="currentColor" stop-opacity="0.34"/>
          <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="peau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="currentColor" stop-opacity="0.55"/>
          <stop offset="0.6" stop-color="currentColor" stop-opacity="0.3"/>
          <stop offset="1" stop-color="currentColor" stop-opacity="0.14"/>
        </linearGradient>
      </defs>
      <rect width="360" height="210" fill="url(#halo)"/>
      <g class="traits-fond" stroke="currentColor" stroke-width="1" opacity="0.16">
        <path d="M-10 186L96 -10M40 222L170 -20M236 222L366 -20M300 222L400 40"/>
      </g>
      <g class="athlete" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${contenu}</g>
    </svg>`;
}

// Une forme du corps : fond sombre, puis la lumière de la couleur par-dessus.
const forme = (trace) => `<path d="${trace}" fill="#101117"/><path d="${trace}" fill="url(#peau)"/>`;
// Un trait qui dessine le relief d'un muscle.
const relief = (trace, opacite = 0.55) => `<path d="${trace}" fill="none" stroke-width="1.2" opacity="${opacite}"/>`;
// Un disque de fonte, vu de profil.
const disque = (x, y, largeur, hauteur) => `
  <rect x="${x}" y="${y}" width="${largeur}" height="${hauteur}" rx="5" fill="#101117"/>
  <rect x="${x}" y="${y}" width="${largeur}" height="${hauteur}" rx="5" fill="currentColor" fill-opacity="0.28"/>
  <path d="M${x + largeur / 2} ${y + 7}V${y + hauteur - 7}" fill="none" stroke-width="1" opacity="0.5"/>`;

const POUSSER = cadre(
  'Athlète de face qui pousse une barre au-dessus de sa tête',
  `
  <path d="M22 38H338" stroke-width="6" fill="none"/>
  ${miroir(`
    ${disque(46, 5, 17, 66)}
    ${disque(65, 12, 13, 52)}
    ${disque(80, 21, 8, 34)}
    <rect x="22" y="33" width="20" height="10" rx="3" fill="#101117"/>
  `)}
  ${forme('M158 108C165 104 172 100 172 94L188 94C188 100 195 104 202 108C214 109 224 114 226 124C222 140 214 148 211 162C208 178 209 196 212 212L148 212C151 196 152 178 149 162C146 148 138 140 134 124C136 114 146 109 158 108Z')}
  ${miroir(`
    ${forme('M106 45C108 58 112 70 121 83C126 86 134 83 137 77C132 66 127 55 124 44C118 40 110 41 106 45Z')}
    ${forme('M121 83C122 97 128 111 140 124C147 126 160 117 164 108C153 101 144 92 137 77C132 84 126 87 121 83Z')}
    ${forme('M140 124C132 116 136 104 150 103C160 102 169 108 170 114C162 124 150 128 140 124Z')}
    <rect x="102" y="29" width="25" height="19" rx="7" fill="#101117"/>
    <rect x="102" y="29" width="25" height="19" rx="7" fill="currentColor" fill-opacity="0.4"/>
    ${relief('M108 31V45M114 31V46M120 31V45', 0.7)}
    <path d="M107 50L126 48L128 58L110 61Z" fill="currentColor" fill-opacity="0.85" stroke="none"/>
    ${relief('M124 90C130 94 138 103 143 114')}
    ${relief('M112 58C116 66 120 72 126 79', 0.4)}
    ${relief('M178 124C170 131 156 132 147 124')}
    ${relief('M148 134C152 142 154 152 154 162', 0.4)}
    ${relief('M178 147C173 149 168 149 165 147M178 159C173 161 168 161 165 159M178 171C173 173 169 173 167 171', 0.45)}
  `)}
  <path d="M164 109C167 122 172 128 180 128C188 128 193 122 196 109L205 112C203 128 210 138 211 146C206 160 208 178 212 212L148 212C152 178 154 160 149 146C150 138 157 128 155 112Z" fill="#101117" fill-opacity="0.82"/>
  ${relief('M180 134V176', 0.4)}
  ${forme('M171 96L172 84L188 84L189 96C186 102 174 102 171 96Z')}
  ${forme('M165 72C165 60 171 54 180 54C189 54 195 60 195 72C195 84 189 93 180 93C171 93 165 84 165 72Z')}
  <path d="M165 72C162 55 172 49 182 50C193 50 198 58 195 72C192 66 190 62 186 62C180 65 171 64 168 62C167 65 166 68 165 72Z" fill="currentColor" stroke="none"/>
  ${relief('M171 72H176M184 72H189M176 83H184', 0.8)}
  <path d="M150 180H210L211 194H149Z" fill="#101117"/>
  <rect x="172" y="182" width="16" height="10" rx="2" fill="none"/>
  `,
);

const TIRER = cadre(
  'Athlète de dos en pleine traction à la barre',
  `
  <path d="M30 30H330" stroke-width="7" fill="none"/>
  ${miroir('<path d="M52 30V-6" stroke-width="6" fill="none"/><path d="M30 22V38" stroke-width="4" fill="none"/>')}
  ${forme('M171 99C168 106 158 106 147 108C132 112 128 126 135 138C146 152 154 168 158 186C156 196 154 204 153 212L207 212C206 204 204 196 202 186C206 168 214 152 225 138C232 126 228 112 213 108C202 106 192 106 189 99Z')}
  ${miroir(`
    ${forme('M110 36C100 52 92 68 93 88C96 96 108 98 113 92C114 74 120 56 130 40C124 32 116 31 110 36Z')}
    ${forme('M93 88C102 106 120 120 142 128C152 126 160 114 158 106C140 103 124 94 113 80C111 90 102 96 93 88Z')}
    ${forme('M142 128C130 122 132 108 147 107C158 106 166 110 168 116C162 126 152 130 142 128Z')}
    <rect x="108" y="20" width="26" height="20" rx="8" fill="#101117"/>
    <rect x="108" y="20" width="26" height="20" rx="8" fill="currentColor" fill-opacity="0.4"/>
    ${relief('M114 23V37M121 22V38M128 23V37', 0.7)}
    <path d="M108 44L128 42L125 52L104 53Z" fill="currentColor" fill-opacity="0.85" stroke="none"/>
    ${relief('M104 92C114 104 126 112 140 118')}
    ${relief('M102 78C104 66 109 56 117 46', 0.4)}
    ${relief('M172 101C166 108 156 110 148 111', 0.7)}
    ${relief('M178 118C170 122 160 120 154 114M154 118C158 132 168 138 176 140', 0.65)}
    ${relief('M137 132C150 140 164 156 174 176', 0.7)}
    ${relief('M147 145C154 156 158 168 161 182', 0.4)}
    ${relief('M174 180C170 174 164 172 160 176', 0.4)}
  `)}
  ${relief('M180 100V184', 0.75)}
  ${forme('M171 101L172 84L188 84L189 101C186 106 174 106 171 101Z')}
  ${miroir(forme('M166 68C161 66 160 73 163 77C164 79 167 79 168 77Z'))}
  ${forme('M165 70C165 58 171 51 180 51C189 51 195 58 195 70C195 82 189 90 180 90C171 90 165 82 165 70Z')}
  <path d="M165 70C163 56 171 50 180 50C189 50 197 56 195 70C194 75 192 79 189 78C187 83 183 80 180 84C177 80 173 83 171 78C168 79 166 75 165 70Z" fill="currentColor" fill-opacity="0.75" stroke="none"/>
  <path d="M171 60C175 56 181 55 187 59M169 68C174 62 183 61 191 66M175 74C178 71 183 71 186 74" fill="none" stroke="#101117" stroke-width="1.2" opacity="0.7"/>
  <path d="M157 186H203L204 199H156Z" fill="#101117"/>
  `,
);

export const illustrationSeance = (type) => (type.startsWith('P') ? POUSSER : TIRER);
