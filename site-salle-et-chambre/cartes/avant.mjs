// La même carte, comme on la voit souvent en salle : tapée au traitement de texte.
// Sert seulement à la comparaison avant / après du site.
import { net, PAGE } from './page.mjs';

export const avant = (carte) => `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;width:${PAGE.l}mm;height:${PAGE.h}mm;padding:14mm 26mm;background:#f4f3ef;color:#222;font:11.2pt/1.22 "Liberation Serif","Times New Roman",serif;text-align:center}
  h1{font-size:30pt;font-style:italic;text-decoration:underline;margin:0 0 1mm}h2{font-size:13pt;text-decoration:underline;margin:4.5mm 0 1mm;text-transform:uppercase}
  p{margin:0}.g{font-weight:bold}</style>
  <h1>${net(carte.nom)}</h1><p><i>${net(carte.sous_titre)}</i></p>
  ${carte.faces[0].rubriques.map((r, i) => `<h2>${net(r.nom)}</h2>${r.plats.map((p, j) => `<p class="${(i + j) % 3 ? '' : 'g'}">${net(p.nom)}${p.detail ? ` (${net(p.detail)})` : ''} ${'.'.repeat(5 + ((j * 7) % 13))} ${net(p.prix)}€</p>`).join('')}`).join('')}
  <h2>${net(carte.faces[0].encadre.titre)} ${net(carte.faces[0].encadre.prix)}€</h2><p>${net(carte.faces[0].encadre.texte)}</p>
  <p style="margin-top:6mm;font-size:9pt">${carte.mentions.map(net).join(' ')}</p></html>`;
