// node --test tests/compte.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { compter } from '../fonctions/compte.mjs';

const envoyer = async (corps, method = 'POST') => {
  const cases = [];
  const r = await compter(new Request('https://x/api/compte', { method, ...(method === 'POST' ? { body: typeof corps === 'string' ? corps : JSON.stringify(corps) } : {}) }), async (...c) => cases.push(c), new Date('2027-01-04T23:30:00Z'));
  return { status: r.status, cases };
};

test('une visite est rangée au jour de Paris, avec sa provenance', async () => {
  const { status, cases } = await envoyer({ quoi: 'restaurant', d_ou: 'a' });
  assert.equal(status, 204);
  assert.deepEqual(cases, [['2027-01-05', 'restaurant', 'a']]);
});
test('une provenance inconnue n’est pas gardée : elle pourrait nommer quelqu’un', async () => {
  const { cases } = await envoyer({ quoi: 'index', d_ou: 'chez-paul' });
  assert.deepEqual(cases, [['2027-01-05', 'index', 'direct']]);
});
test('le reste est refusé', async () => {
  for (const [corps, m, attendu] of [['pas du json', 'POST', 400], [{ quoi: '../../x' }, 'POST', 400], ['null', 'POST', 400], ['x'.repeat(300), 'POST', 413], ['', 'GET', 405]]) {
    const { status, cases } = await envoyer(corps, m);
    assert.equal(status, attendu);
    assert.equal(cases.length, 0);
  }
});
