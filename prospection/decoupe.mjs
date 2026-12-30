// Nettoyer les noms et les prix d'une carte, et la répartir sur une ou deux faces.
export const prix = (t) => t.split('/').map((x) => {
  const n = Number(x.trim().replace(',', '.'));
  return Number.isNaN(n) ? x.trim() : Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
}).join(' / ');
// « Restaurant - Jeanjean » → « Jeanjean », « O'Raven - Bar à Tapas » → « O'Raven »
export const GENRE = /^(?:(?:bar|restaurant|brasserie|h[ôo]tel|auberge|pub|caf[ée]|pizzeria|cr[êe]perie|bistrot?)[\s,/&-]*)+-\s*(?=\S)/i;
export const enseigne = (t) => t.replace(/['’`´]{2,}/g, "'").replace(/\s*\([^)]*\)/g, '').replace(GENRE, '').replace(/^(h[ôo]tel[ -]restaurant|restaurant pizzeria|bar[ -]restaurant|restaurant|brasserie restaurant)\s*(-\s*)?(?=\S)(?!d['’]|(?:du|de|des|la poste)\s)/i, '').replace(/\s+-\s+.+$/, '')
  .replace(/^([ld]['’])\s+/i, '$1').replace(/^./, (x) => x.toUpperCase()).trim() || t;
// Les fautes d'accent sans ambiguïté, fréquentes sur les sites : on les corrige. « glace », « sucre », « roti » ou « pate » peuvent être justes, on n'y touche pas.
const ACCENTS = { entrees: 'entrées', entree: 'entrée', cafe: 'café', cafes: 'cafés', creme: 'crème', cremes: 'crèmes', crepe: 'crêpe', crepes: 'crêpes', legume: 'légume', legumes: 'légumes', brulee: 'brûlée', brulees: 'brûlées',
  epinard: 'épinard', epinards: 'épinards', specialite: 'spécialité', specialites: 'spécialités', aperitif: 'apéritif', aperitifs: 'apéritifs', supplement: 'supplément', supplements: 'suppléments', biere: 'bière', bieres: 'bières',
  boeuf: 'bœuf', boeufs: 'bœufs', oeuf: 'œuf', oeufs: 'œufs', coeur: 'cœur', coeurs: 'cœurs', soeur: 'sœur', soeurs: 'sœurs', eclat: 'éclat', eclats: 'éclats', entrecote: 'entrecôte', entrecotes: 'entrecôtes', puree: 'purée', profiterolles: 'profiteroles', gouter: 'goûter' };
const casse = (modele, mot) => (modele === modele.toUpperCase() && modele.length > 1 ? mot.toUpperCase() : modele[0] === modele[0].toUpperCase() ? mot[0].toUpperCase() + mot.slice(1) : mot);
export const accents = (t) => t.replace(/(?<![\p{L}'’])\p{L}+(?!\p{L})|(?<=['’])\p{L}+(?!\p{L})/gu, (m) => { const bon = ACCENTS[m.toLowerCase()]; return bon ? casse(m, bon) : m; });

export const propre = (t) => accents(t).replace(/<br\s*\/?>/gi, '. ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/^\s*[-–—]\s*(?=de \d+ ans)/, 'Moins ').replace(/^[\s\-–—•:.]+(?=\S)/, '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{058D}\u{058E}*]/gu, '').replace(/\bVG?\s+(?=(?:Végétarien|Végan|Vegan)\b)/g, '').replace(/\s+/g, ' ').replace(/[\s.:;,–-]+$/, '').trim();
// Un nom de plat commence par une majuscule, même si le site l'écrit autrement.
export const majuscule = (t) => t.replace(/^\p{Ll}/u, (x) => x.toUpperCase());

// Garde au plus « max » plats, en prenant dans chaque rubrique à proportion de sa taille.
export function extrait(rubriques, max) {
  const total = rubriques.reduce((n, r) => n + r.plats.length, 0);
  return rubriques.map((r) => ({ ...r, plats: r.plats.slice(0, Math.max(1, Math.floor((r.plats.length * max) / total))) })).slice(0, max > 24 ? 10 : 6);
}

export const poidsPlat = (p) => 1 + (p.detail ? Math.ceil(p.detail.length / 55) * 0.8 : 0);
export const poids = (r) => 2 + r.plats.reduce((n, p) => n + poidsPlat(p), 0);

// Part de la colonne la plus chargée quand on range les rubriques au mieux sur deux colonnes (0,5 = parfait).
function desequilibre(rubriques) {
  const p = rubriques.map(poids), total = p.reduce((a, b) => a + b, 0);
  let mieux = 1;
  for (let c = 0; c < 2 ** Math.min(p.length - 1, 12); c++) { const d = p.reduce((n, x, i) => n + (i && (c >> (i - 1)) & 1 ? x : 0), 0); mieux = Math.min(mieux, Math.max(d, total - d) / total); }
  return mieux;
}

// Une rubrique qui prend presque toute la face laisserait une colonne vide : on la continue dans l'autre colonne, si ça aide.
export function equilibrer(rubriques) {
  const total = rubriques.reduce((n, r) => n + poids(r), 0);
  const i = rubriques.findIndex((r) => poids(r) > total * 0.62 && r.plats.length >= 4);
  if (i < 0) return rubriques;
  const r = rubriques[i];
  let somme = 2 + rubriques.slice(0, i).reduce((n, x) => n + poids(x), 0), ici = 0;
  while (ici < r.plats.length - 2 && (ici < 2 || somme + poidsPlat(r.plats[ici]) / 2 < (total + 2) / 2)) somme += poidsPlat(r.plats[ici++]);
  const coupe = [...rubriques.slice(0, i), { ...r, plats: r.plats.slice(0, ici) }, { ...r, nom: `${r.nom} (suite)`, plats: r.plats.slice(ici) }, ...rubriques.slice(i + 1)];
  return desequilibre(coupe) < desequilibre(rubriques) - 0.08 ? coupe : rubriques;
}

// Coupe les rubriques en deux faces de même poids, sans séparer une rubrique.
export function faces(rubriques, deux, uneColonne = false) {
  const ranger = uneColonne ? (r) => r : equilibrer;
  if (!deux) return [{ rubriques: ranger(rubriques) }];
  const p = rubriques.map(poids);
  const total = p.reduce((a, b) => a + b, 0);
  let mieux = [Infinity, 1];
  for (let i = 1, s = p[0]; i < rubriques.length; s += p[i++]) if (Math.abs(total - 2 * s) < mieux[0]) mieux = [Math.abs(total - 2 * s), i];
  return [rubriques.slice(0, mieux[1]), rubriques.slice(mieux[1])].map((r) => ({ rubriques: ranger(r) }));
}

// « Menu 23,90 : jambon cru 23,90, faisselle 23,90 » : le prix est celui du menu, on ne l'écrit qu'une fois.
export const formules = (rubriques) => rubriques.map((r) => (/menu|formule/i.test(r.nom) && r.plats.length > 1 && r.plats.every((p) => p.prix === r.plats[0].prix) ? { ...r, prix_unique: r.plats[0].prix } : r));
