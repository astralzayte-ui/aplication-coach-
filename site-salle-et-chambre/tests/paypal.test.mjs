// node --test tests/paypal.test.mjs : un faux PayPal répond à la place du vrai. Demande societe.prive.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

const recu = [];
let panne = false;
const faux = createServer(async (q, r) => {
  let corps = '';
  for await (const m of q) corps += m;
  recu.push({ chemin: q.url, cle: q.headers.authorization, corps });
  const dire = (code, j) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(j)); };
  if (panne) return dire(500, { name: 'INTERNAL_SERVER_ERROR' });
  if (q.url === '/v1/oauth2/token') return dire(200, { access_token: 'jeton' });
  if (q.url.endsWith('/send')) return dire(200, { rel: 'payer-view', href: 'https://www.paypal.com/invoice/p/#INV2TEST' });
  return dire(201, { id: 'INV2-TEST' });
});
await new Promise((ok) => { faux.listen(0, ok); });
Object.assign(process.env, { PAYPAL_URL: `http://127.0.0.1:${faux.address().port}`, PAYPAL_ID: 'id', PAYPAL_SECRET: 'secret' });
const { default: commander, tvaValide } = await import('../fonctions/paypal.mjs');
test.after(() => faux.close());

const bon = { offre: '50', restaurant: 'Chez Élise', societe: 'Élise SARL', adresse: '1 rue Neuve', code_postal: '69 002', ville: 'Lyon', email: 'contact@exemple.fr', tva: 'fr 83 404 833 048' };
const envoyer = async (d, origin = 'https://exemple.com') => {
  recu.length = 0;
  const r = await commander(new Request('https://exemple.com/api/paypal', { method: 'POST', headers: { origin }, body: JSON.stringify(d) }));
  return { status: r.status, ...(await r.json()) };
};

test('une bonne commande donne la page de paiement et une facture complète', async () => {
  const r = await envoyer({ ...bon, prix: 1, ht: 1 });
  assert.equal(r.url, 'https://www.paypal.com/invoice/p/#INV2TEST');
  assert.deepEqual(recu.map((x) => x.chemin), ['/v1/oauth2/token', '/v2/invoicing/invoices', '/v2/invoicing/invoices/INV2-TEST/send']);
  assert.equal(recu[1].cle, 'Bearer jeton');
  const f = JSON.parse(recu[1].corps);
  assert.deepEqual(f.items[0].unit_amount, { currency_code: 'EUR', value: '249.00' });
  assert.match(f.detail.note, /FR83404833048/);
  assert.match(f.detail.terms_and_conditions, /Autoliquidation/);
  assert.equal(f.primary_recipients[0].billing_info.address.postal_code, '69002');
  assert.ok(f.primary_recipients[0].billing_info.additional_info.length <= 40);
  assert.equal(JSON.parse(recu[2].corps).send_to_recipient, true);
});

test('la carte digitale est facturée à son prix, sans livraison', async () => {
  await envoyer({ ...bon, offre: 'digitale' });
  const f = JSON.parse(recu[1].corps);
  assert.deepEqual(f.items[0].unit_amount, { currency_code: 'EUR', value: '79.00' });
  assert.doesNotMatch(f.items[0].name + f.detail.note, /livraison|A4|arrivent/);
});

test('une mauvaise demande n’arrive jamais chez PayPal', async () => {
  for (const [d, origin, status] of [
    [{ ...bon, offre: 'reimpression' }, undefined, 400], [{ ...bon, offre: '__proto__' }, undefined, 400], [{ ...bon, email: 'a@b' }, undefined, 400],
    [{ ...bon, ville: ' ' }, undefined, 400], [{ ...bon, code_postal: '1000' }, undefined, 400], [{ ...bon, tva: 'FR84404833048' }, undefined, 400],
    [{}, undefined, 400], [bon, 'https://ailleurs.com', 403],
  ]) {
    const r = await envoyer(d, origin);
    assert.equal(r.status, status);
    assert.ok(r.erreur);
    assert.equal(recu.length, 0);
  }
});

test('le numéro de TVA est contrôlé', () => {
  assert.ok(tvaValide('FR83404833048'));
  assert.ok(tvaValide('FRK7399859412'));
  for (const t of ['FR82404833048', 'BE0404833048', 'FR8340483304', '']) assert.equal(tvaValide(t), false);
});

test('une panne ou une clé absente est signalée au site', async () => {
  panne = true;
  assert.equal((await envoyer(bon)).status, 502);
  panne = false;
  delete process.env.PAYPAL_SECRET;
  const r = await envoyer(bon);
  assert.equal(r.status, 502);
  assert.equal(recu.length, 0);
});
