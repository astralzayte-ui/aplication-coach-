// Usage : NODE_USE_ENV_PROXY=1 node messages.mjs              tous les messages reçus par le site, puis les visites
//         NODE_USE_ENV_PROXY=1 node messages.mjs 2027-01-04   seulement depuis ce jour
// Les fichiers envoyés par les restaurants sont rangés dans sortie/recus. La clé reste dans le coffre de l'environnement.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RECUS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sortie', 'recus');
const depuis = process.argv[2] ?? '2000-01-01';
const appeler = async (chemin, corps) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${chemin}`, {
    method: corps ? 'POST' : 'GET', headers: { Authorization: 'Bearer dummy', 'Content-Type': 'application/json' }, body: corps && JSON.stringify(corps),
  });
  const { success, errors, result } = await r.json();
  if (!success) throw new Error(`${chemin} : ${JSON.stringify(errors)}`);
  return result;
};
const [{ id: compte }] = await appeler('');
const base = (await appeler(`${compte}/d1/database?name=lacarteneuve`)).find((b) => b.name === 'lacarteneuve').uuid;
const lire = async (sql, ...params) => (await appeler(`${compte}/d1/database/${base}/query`, { sql, params }))[0].results;

const messages = await lire('SELECT * FROM messages WHERE recu >= ? ORDER BY recu', depuis);
for (const m of messages) {
  console.log(`${m.recu.slice(0, 16)}  ${m.formulaire}${m.robot ? ' (peut-être un robot)' : ''}  ${m.id}`);
  for (const [c, v] of Object.entries(JSON.parse(m.champs))) console.log(`    ${c} : ${v}`);
  for (const { champ, nom, morceaux } of await lire('SELECT champ, MIN(nom) AS nom, COUNT(*) AS morceaux FROM fichiers WHERE envoi = ? GROUP BY champ', m.id)) {
    let texte = '';
    for (let n = 0; n < morceaux; n++) texte += (await lire('SELECT morceau FROM fichiers WHERE envoi = ? AND champ = ? AND n = ?', m.id, champ, n))[0].morceau;
    const f = path.join(RECUS, `${m.id.slice(0, 8)}-${champ}-${nom.replace(/[^\w.-]+/g, '_').slice(-60)}`);
    await mkdir(RECUS, { recursive: true });
    await writeFile(f, Buffer.from(texte, 'base64'));
    console.log(`    ${champ} : ${f}`);
  }
}
console.log(`${messages.length} message(s) depuis ${depuis}`);
console.table(await lire('SELECT jour, quoi, d_ou AS provenance, nombre FROM visites WHERE jour >= ? ORDER BY jour, quoi, d_ou', depuis));
