/* AMBRE NOIRE — parler à CJ Dropshipping (API 2.0).
   La clé CJ est rangée dans Cloudflare (CJ_API_KEY), jamais dans le code.
   Le jeton CJ dure longtemps : on le garde dans la base (table reglages) pour ne pas en redemander à chaque vente. */
const CJ = 'https://developers.cjdropshipping.com/api2.0/v1';
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export const tropDeDemandes = (m) => /too many requests|qps/i.test(String(m || ''));

async function lireReglage(db, cle) {
  const r = await db.prepare('SELECT valeur FROM reglages WHERE cle = ?1').bind(cle).first();
  return r ? r.valeur : null;
}
async function ecrireReglage(db, cle, valeur) {
  await db.prepare('INSERT INTO reglages (cle, valeur, maj) VALUES (?1, ?2, ?3) ON CONFLICT (cle) DO UPDATE SET valeur = ?2, maj = ?3')
    .bind(cle, valeur, new Date().toISOString()).run();
}

export async function jetonCJ(env, forcer = false) {
  if (!forcer && env.DB) {
    const j = await lireReglage(env.DB, 'cj_jeton');
    if (j) {
      const { jeton, fin } = JSON.parse(j);
      if (jeton && Date.parse(fin) - Date.now() > 24 * 3600 * 1000) return jeton;
    }
  }
  let d = {}, r;
  for (let essai = 0; essai < 5; essai++) {
    r = await fetch(CJ + '/authentication/getAccessToken', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ apiKey: env.CJ_API_KEY })
    });
    d = await r.json().catch(() => ({}));
    if (!tropDeDemandes(d.message)) break;
    await pause(800 * (essai + 1));
  }
  if (!d.result || !d.data || !d.data.accessToken) throw new Error('CJ jeton refusé : ' + (d.message || r.status));
  if (env.DB) await ecrireReglage(env.DB, 'cj_jeton', JSON.stringify({ jeton: d.data.accessToken, fin: d.data.accessTokenExpiryDate }));
  return d.data.accessToken;
}

export async function appelCJ(env, chemin, corps) {
  let jeton = await jetonCJ(env), renouvele = false;
  for (let essai = 0; essai < 6; essai++) {
    const r = await fetch(CJ + chemin, {
      method: corps ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', 'CJ-Access-Token': jeton, platformToken: '' },
      body: corps ? JSON.stringify(corps) : undefined
    });
    const d = await r.json().catch(() => ({ result: false, message: 'réponse illisible ' + r.status }));
    // jeton périmé ou refusé : on en redemande un, une seule fois
    if (!d.result && !renouvele && /token/i.test(d.message || '')) { renouvele = true; jeton = await jetonCJ(env, true); continue; }
    if (!d.result && tropDeDemandes(d.message)) { await pause(800 * (essai + 1)); continue; }
    return d;
  }
  return { result: false, message: 'Too Many Requests (CJ, après plusieurs essais)' };
}

/* le solde du portefeuille CJ, en dollars (null si on ne sait pas) */
export async function soldeCJ(env) {
  const d = await appelCJ(env, '/shopping/pay/getBalance');
  return d && d.result && d.data ? Number(d.data.amount || 0) : null;
}
