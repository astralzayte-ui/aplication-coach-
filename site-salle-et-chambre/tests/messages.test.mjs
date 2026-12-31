// node --test tests/messages.test.mjs : une vraie base SQLite en mémoire, comme celle de l'hébergeur.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { deposer, recevoir, tropVite } from '../fonctions/messages.mjs';

const SQL = await readFile(new URL('../fonctions/base.sql', import.meta.url), 'utf8');
const ouvrir = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(SQL);
  const prepare = (sql, v = []) => ({ bind: (...w) => prepare(sql, w), run: async () => db.prepare(sql).run(...v), first: async () => db.prepare(sql).get(...v) ?? null });
  return { prepare, lire: (sql) => db.prepare(sql).all() };
};
const JOUR = new Date('2027-01-04T10:00:00Z');
const ENVOI = 'a'.repeat(32);
const poster = (base, champs, { entetes = { 'x-site': '1' }, quand = JOUR, method = 'POST' } = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(champs)) f.append(k, v);
  return recevoir(new Request('https://x/api/message', { method, headers: entetes, ...(method === 'POST' ? { body: f } : {}) }), base, quand);
};
const morceau = (base, q, corps = 'AAAA', entetes = {}, quand = JOUR) => deposer(new Request(`https://x/api/fichier?${new URLSearchParams({ envoi: ENVOI, champ: 'carte', n: 0, nom: 'menu.pdf', type: 'application/pdf', ...q })}`, { method: 'POST', headers: entetes, body: corps }), base, quand);

test('un message est gardé avec ses seuls champs connus', async () => {
  const base = ouvrir();
  assert.equal((await poster(base, { 'form-name': 'retour', avis: 'corrections', message: ' Le prix a changé ', email: 'a@b.fr', intrus: 'x' })).status, 204);
  const [m] = base.lire('SELECT * FROM messages');
  assert.deepEqual([m.formulaire, m.robot, JSON.parse(m.champs)], ['retour', 0, { avis: 'corrections', message: 'Le prix a changé', email: 'a@b.fr' }]);
});
test('un message de robot est gardé, avec sa marque', async () => {
  const base = ouvrir();
  assert.equal((await poster(base, { 'form-name': 'desinscription', email: 'a@b.fr', 'site-web': 'spam' })).status, 204);
  assert.equal(base.lire('SELECT robot FROM messages')[0].robot, 1);
});
test('sans script, le visiteur arrive sur la page de confirmation', async () => {
  const base = ouvrir();
  const r = await poster(base, { 'form-name': 'desinscription', email: 'a@b.fr' }, { entetes: {} });
  assert.deepEqual([r.status, r.headers.get('location')], [303, '/desinscription-faite']);
  await poster(base, { 'form-name': 'formulaire', restaurant: 'Chez X', carte: new File(['x'], 'menu.pdf') }, { entetes: {} });
  assert.match(base.lire("SELECT champs FROM messages WHERE formulaire = 'formulaire'")[0].champs, /menu\.pdf \(fichier à redemander\)/);
});
test('le reste est refusé et ne laisse rien', async () => {
  const base = ouvrir();
  for (const [champs, o, attendu] of [[{ 'form-name': 'autre', email: 'a' }, {}, 400], [{ 'form-name': '__proto__', email: 'a' }, {}, 400], [{ 'form-name': 'retour' }, {}, 400], [{}, { method: 'GET' }, 405],
    [{ 'form-name': 'desinscription', email: 'a' }, { entetes: { origin: 'https://ailleurs.fr' } }, 403]]) assert.equal((await poster(base, champs, o)).status, attendu);
  assert.equal(base.lire('SELECT * FROM messages').length, 0);
});
test('un fichier arrive en morceaux, avant son message', async () => {
  const base = ouvrir();
  for (const n of [0, 1]) assert.equal((await morceau(base, { n })).status, 204);
  assert.equal((await poster(base, { 'form-name': 'formulaire', restaurant: 'X', envoi: ENVOI })).status, 204);
  assert.equal(base.lire('SELECT * FROM fichiers JOIN messages ON id = envoi').length, 2);
});
test('un mauvais morceau est refusé', async () => {
  const base = ouvrir();
  for (const [q, corps, attendu] of [[{ envoi: '../x' }, 'AAAA', 400], [{ champ: 'autre' }, 'AAAA', 400], [{ n: 12 }, 'AAAA', 400], [{ n: -1 }, 'AAAA', 400], [{}, '<script>', 400], [{}, 'A'.repeat(900001), 413]]) assert.equal((await morceau(base, q, corps)).status, attendu);
  assert.equal((await morceau(base, {}, 'AAAA', { origin: 'https://ailleurs.fr' })).status, 403);
  assert.equal(base.lire('SELECT * FROM fichiers').length, 0);
});
test('un fichier sans message disparaît le lendemain, les autres restent', async () => {
  const base = ouvrir();
  await morceau(base, {});
  await poster(base, { 'form-name': 'formulaire', restaurant: 'X', envoi: ENVOI });
  await morceau(base, { envoi: 'b'.repeat(32) });
  await poster(base, { 'form-name': 'desinscription', email: 'a@b.fr' }, { quand: new Date('2027-01-06T10:00:00Z') });
  assert.deepEqual(base.lire('SELECT envoi FROM fichiers').map((x) => x.envoi), [ENVOI]);
});
test('au-delà de la limite par minute, on refuse, puis ça repart', async () => {
  const base = ouvrir();
  const refus = [];
  for (let i = 0; i < 4; i++) refus.push(await tropVite(base, 'x', 3, JOUR));
  assert.deepEqual(refus, [false, false, false, true]);
  assert.equal(await tropVite(base, 'x', 3, new Date('2027-01-05T10:01:00Z')), false);
  assert.equal(base.lire('SELECT * FROM freins').length, 1);
});
