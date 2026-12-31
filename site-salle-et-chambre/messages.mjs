// Usage : NODE_USE_ENV_PROXY=1 node messages.mjs            tous les messages reçus par le site, puis les visites
//         NODE_USE_ENV_PROXY=1 node messages.mjs 2027-01-04   seulement depuis ce jour
// L'hébergeur range parfois une vraie réponse ou une désinscription dans ses indésirables, sans prévenir personne.
// On lit donc toujours les deux boîtes. La clé reste dans le coffre de l'environnement, jamais ici.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const { siteId } = JSON.parse(await readFile(path.join(ICI, '.netlify', 'state.json'), 'utf8'));
const depuis = process.argv[2] ?? '2000-01-01';
const lire = async (chemin) => {
  const r = await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/${chemin}`, { headers: { Authorization: 'Bearer dummy' } });
  if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
  return r.json();
};
const toutes = async (etat) => {
  const recues = [];
  for (let page = 1; ; page += 1) {
    const lot = await lire(`submissions?state=${etat}&per_page=100&page=${page}`);
    recues.push(...lot.map((m) => ({ ...m, etat })));
    if (lot.length < 100) return recues;
  }
};

const messages = (await Promise.all(['verified', 'spam'].map(toutes))).flat()
  .filter((m) => m.created_at.slice(0, 10) >= depuis).sort((a, b) => a.created_at.localeCompare(b.created_at));
const INUTILE = new Set(['ip', 'user_agent', 'referrer', 'site-web', 'form-name']);
for (const m of messages) {
  const champs = Object.entries(m.data).filter(([c, v]) => v && !INUTILE.has(c)).map(([c, v]) => `${c} : ${typeof v === 'object' ? v.url : v}`);
  console.log(`${m.created_at.slice(0, 16)}  ${m.form_name}${m.etat === 'spam' ? ' (rangé en indésirable)' : ''}\n    ${champs.join('\n    ')}`);
}
console.log(`${messages.length} message(s) depuis ${depuis}`);

const outil = process.env.NETLIFY_CLI ?? 'netlify';
try {
  const { stdout } = await promisify(execFile)(outil, ['blobs:list', 'visites', '--json'], { cwd: ICI, maxBuffer: 1e8, env: { ...process.env, NETLIFY_AUTH_TOKEN: 'dummy', NODE_NO_WARNINGS: '1' } });
  const visites = {};
  for (const { key } of JSON.parse(stdout.slice(stdout.indexOf('{'))).blobs) {
    const [jour, quoi, d_ou] = key.split('/');
    if (jour >= depuis) { visites[jour] ??= {}; visites[jour][`${quoi} ${d_ou}`] = (visites[jour][`${quoi} ${d_ou}`] ?? 0) + 1; }
  }
  console.log('visites :', visites);
} catch (e) {
  console.log('visites illisibles :', e.message.slice(0, 200));
}
