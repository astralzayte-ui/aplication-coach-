// Extrait les icônes libres (game-icons CC BY 3.0, Phosphor MIT) dans engine/assets/icons.js
// Usage : node tools/icones.cjs   (ajouter une icône = ajouter une ligne dans LISTE)
const fs = require('fs');
const g = require('../node_modules/@iconify-json/game-icons/icons.json');
const ph = require('../node_modules/@iconify-json/ph/icons.json');
const LISTE = {
  chien: 'g:wolf-head', faucon: 'g:eagle-head', monde: 'g:earth-africa-europe', coureur: 'g:sprint',
  feu: 'g:fire', flamme: 'g:flame', tirelire: 'g:piggy-bank', bouteille: 'g:brandy-bottle', joint: 'g:cigarette',
  chaine: 'g:crossed-chains', herbe: 'g:high-grass', couteau: 'g:dripping-knife', bulle: 'g:chat-bubble',
  flocon: 'g:snowflake-2', etincelles: 'g:sparkles', billets: 'g:money-stack', micro: 'g:old-microphone',
  mallette: 'g:briefcase', ailes: 'g:angel-wings', coeur: 'g:broken-heart', larmes: 'g:tear-tracks',
  carrefour: 'g:crossroad', crane: 'g:death-skull', couronne: 'g:crown', oeil: 'g:beast-eye',
  eclaboussure: 'g:splash', etoile: 'g:falling-star', menottes: 'g:handcuffs', pistolet: 'g:pistol-gun',
  horloge: 'g:alarm-clock', masque: 'g:duality-mask', cerveau: 'g:brain',
  silhouette: 'g:person', silhouette_course: 'p:person-simple-run-fill', silhouette_marche: 'p:person-simple-walk-fill',
  foot: 'g:soccer-kick', argent_main: 'g:take-my-money', lit: 'g:person-in-bed', cycle: 'g:cycle', viseur: 'g:convergence-target',
  prof: 'g:teacher', vague: 'g:big-wave', terre_fissure: 'g:earth-crack', levres: 'g:lips', croix: 'g:cross-mark',
  lingots: 'g:gold-bar', dragon: 'g:dragon-head', sortie: 'g:exit-door', poignee: 'g:shaking-hands', oreille: 'p:ear-fill',
  ondes: 'g:sound-waves', oiseau: 'p:bird-fill', certifie: 'p:seal-check-fill', trophee: 'g:trophy-cup', rose: 'g:rose',
  cartes: 'p:cards-fill', drapeau: 'g:checkered-flag', faucheuse: 'g:grim-reaper', ecart: 'g:van-damme-split',
  separe: 'g:split-body', danse: 'g:avoidance', assis: 'g:despair', crie: 'g:shouting', verre: 'g:glass-shot',
  main_stop: 'p:hand-palm-fill', ballon: 'g:soccer-ball', seringue: 'g:syringe', fiole: 'g:potion-ball', poignee_main: 'g:shaking-hands', calculatrice: 'p:calculator-fill', sifflet: 'g:whistle', gant_boxe: 'g:boxing-glove', puzzle: 'g:puzzle', petard: 'g:firework-rocket', tequila: 'g:martini', boule_disco: 'g:disco-ball', billes: 'g:marbles', cible2: 'g:target-arrows', pixels: 'p:grid-four-fill',
  chauve_souris: 'g:bat', lune_chauves: 'g:moon-bats', matraque: 'g:telescopic-baton', sablier: 'g:hourglass', labyrinthe: 'g:maze', sac_dos: 'g:backpack', portefeuille: 'g:wallet', calendrier: 'g:calendar', bebe: 'g:baby-face', brouillard: 'p:cloud-fog-fill', question: 'p:question-fill', carrefour2: 'g:crossroad', boussole: 'g:compass', liasse: 'g:money-stack',
  plume: 'g:quill-ink', soleil: 'g:sun', coeur_plein: 'p:heart-fill', cash: 'g:cash', poing: 'g:fist', tv_icone: 'g:tv',
  main_couteau: 'g:knife-thrust', poing_pied: 'g:high-kick', marche: 'g:walk', medaille: 'g:laurels-trophy', billet: 'g:banknote',
  van: 'p:van-fill', avion: 'p:airplane-landing-fill', champagne: 'p:champagne-fill', cigare: 'g:cigar', robe: 'p:dress-fill',
  demon: 'g:devil-mask', appareil_photo: 'g:photo-camera', biceps: 'g:biceps', banane: 'g:banana', deux_doigts: 'p:hand-peace-fill',
  palmier: 'g:palm-tree', cadeau: 'p:gift-fill', voiture: 'p:car-profile-fill', oeufs: 'g:fried-eggs', couverts: 'p:fork-knife-fill',
  sac: 'g:hand-bag', sable: 'g:quicksand', danger: 'p:warning-fill', confettis: 'p:confetti-fill', lunettes: 'g:sunglasses',
  groupe: 'p:users-three-fill', bague: 'g:big-diamond-ring', coeur_brise: 'p:heart-break-fill', lotus: 'g:lotus', elephant: 'g:elephant-head',
  impact: 'g:impact-point', lauriers: 'g:laurel-crown', notes_musique: 'p:music-notes-fill', rouge_levres: 'g:lipstick', diablotin: 'g:imp-laugh',
  pause_rond: 'p:pause-circle-fill', bloc_notes: 'p:clipboard-text-fill', bouchon_champ: 'g:champagne-cork', quille: 'g:bowling-strike',
  telephone: 'g:smartphone', verre_vin: 'p:wine-fill', couronne_reine: 'g:queen-crown', cible: 'g:bullseye', drapeau_vol: 'g:flying-flag',
};
const out = {};
// logos/images dessinés à la main (originaux, pas de licence à créditer)
const PERSO = {
  langue_tiree: { w: 512, h: 512, body: '<path fill="currentColor" fill-rule="evenodd" d="M56 230a200 200 0 1 0 400 0a200 200 0 1 0 -400 0Z M156 180a30 30 0 1 0 60 0a30 30 0 1 0 -60 0Z M298 156L368 182L298 208L312 182Z M134 292Q256 352 378 292Q370 356 330 372Q336 512 256 512Q176 512 182 372Q142 356 134 292Z"/><path fill="currentColor" fill-rule="evenodd" d="M198 336L314 336L314 420Q316 494 256 494Q196 494 198 420Z M250 366Q256 362 262 366L260 440Q256 446 252 440Z"/>' },
};
for (const [nom, ic] of Object.entries(PERSO)) out[nom] = { ...ic, source: 'dessin original' };
for (const [nom, src] of Object.entries(LISTE)) {
  const [lib, id] = src.split(':');
  const set = lib === 'g' ? g : ph;
  const ic = set.icons[id];
  if (!ic) { console.error('absente', src); continue; }
  const w = ic.width || set.width || 512, h = ic.height || set.height || 512;
  out[nom] = { w, h, body: ic.body, source: lib === 'g' ? 'game-icons.net (CC BY 3.0)' : 'Phosphor Icons (MIT)' };
}
fs.writeFileSync(__dirname + '/../engine/assets/icons.js', 'window.ICONS = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).length, 'icônes');
