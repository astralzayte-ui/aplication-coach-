import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fabriquer } from './fabriquer.mjs';
import { page } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const lire = async (n) => JSON.parse(await readFile(new URL(`exemples/${n}.json`, import.meta.url), 'utf8'));
const navigateur = await chromium.launch();
const sortie = await mkdtemp(path.join(tmpdir(), 'test-'));
after(async () => { await navigateur.close(); await rm(sortie, { recursive: true, force: true }); });

test('le PDF a le format de l’imprimeur et une page par face', async () => {
  const carte = await lire('bistrot');
  await fabriquer(carte, sortie, 'bistrot', navigateur);
  const pdf = (await readFile(path.join(sortie, 'bistrot.pdf'))).toString('latin1');
  const formats = [...pdf.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/g)];
  assert.equal(formats.length, carte.faces.length);
  for (const [, l, h] of formats) {
    assert.ok(Math.abs(l / 72 * 25.4 - 216) < 0.3 && Math.abs(h / 72 * 25.4 - 303) < 0.3, `${l} × ${h}`);
  }
});

test('une carte trop longue est refusée au lieu d’être coupée', async () => {
  const carte = await lire('mer');
  carte.faces[0].rubriques = Array(5).fill(carte.faces[0].rubriques).flat();
  await assert.rejects(fabriquer(carte, sortie, 'trop', navigateur), /trop de plats/);
});

test('un prix oublié arrête tout', async () => {
  const carte = await lire('mer');
  delete carte.faces[0].rubriques[0].plats[0].prix;
  assert.throws(() => page(carte), /prix manquant : Six huîtres/);
});

test('le texte d’un menu ne peut pas injecter de code', async () => {
  const carte = await lire('mer');
  carte.nom = '<script>x</script>';
  assert.ok(!page(carte).includes('<script>'));
});
