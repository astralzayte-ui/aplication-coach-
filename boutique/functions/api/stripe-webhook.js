/* AMBRE NOIRE — Stripe prévient : « cette cliente a payé ».
   1. on vérifie que l'avis vient VRAIMENT de Stripe (signature, secret STRIPE_WEBHOOK_SECRET)
   2. on ne traite chaque paiement qu'une fois (table ventes)
   3. on crée la commande chez CJ avec l'adresse de la cliente
      - CJ_PAIEMENT = 'solde' : CJ se paie tout seul sur le portefeuille CJ
      - sinon (par défaut) : la commande est créée SANS paiement, Julien clique « Payer » chez CJ
   4. on prévient Julien par e-mail (si Brevo accepte l'envoi)
   Rien ici ne peut sortir d'argent de Stripe. */
import { preparer } from '../../lib/bd.js';
import { appelCJ, tropDeDemandes } from '../../lib/cj.js';
import { VARIANTES, LOGISTIQUE } from '../../lib/variantes.js';

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function signatureValide(corps, entete, secret) {
  if (!entete || !secret) return false;
  const parts = Object.fromEntries(entete.split(',').map((x) => x.split('=')).filter((x) => x.length === 2).map(([k, v]) => [k, v]));
  const t = parts.t;
  const v1 = entete.split(',').filter((x) => x.startsWith('v1=')).map((x) => x.slice(3));
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const cle = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const attendu = hex(await crypto.subtle.sign('HMAC', cle, enc.encode(t + '.' + corps)));
  return v1.some((s) => s.length === attendu.length && s === attendu);
}

async function prevenir(env, sujet, texte) {
  if (!env.BREVO_API_KEY) return;
  try {
    await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Boutique Ambre Noire', email: 'ambrenoirparis@gmail.com' },
        to: [{ email: 'ambrenoirparis@gmail.com' }],
        subject: sujet, textContent: texte
      })
    });
  } catch (e) { console.log('e-mail impossible', e.message); }
}

export async function onRequestPost({ request, env }) {
  const corps = await request.text();
  // le secret du webhook : rangé dans Cloudflare (boutique), ou dans la base (copie de test, créée par /api/installer-test)
  let secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret && env.DB) {
    await preparer(env.DB);
    const r = await env.DB.prepare("SELECT valeur FROM reglages WHERE cle = 'stripe_webhook_secret'").first();
    secret = r && r.valeur;
  }
  if (!(await signatureValide(corps, request.headers.get('stripe-signature'), secret)))
    return new Response('signature', { status: 400 });

  const ev = JSON.parse(corps);
  if (ev.type !== 'checkout.session.completed') return new Response('ignoré');
  return traiterSession(env, ev.data.object);
}

/* une vente payée → la commande CJ (appelé par le webhook, ou pour rejouer une vente en erreur) */
export async function traiterSession(env, s) {
  if (s.payment_status !== 'paid') return new Response('pas payé');

  const db = env.DB;
  await preparer(db);
  const deja = await db.prepare('SELECT statut FROM ventes WHERE session = ?1').bind(s.id).first();
  if (deja && deja.statut !== 'erreur') return new Response('déjà traité');

  const total = (s.amount_total || 0) / 100;
  const articles = String((s.metadata && s.metadata.articles) || '');
  const livraison = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {};
  const adr = livraison.address || (s.customer_details && s.customer_details.address) || {};
  const client = s.customer_details || {};
  const nomClient = livraison.name || client.name || '';
  const resume = `Total payé : ${total.toFixed(2)} €\nArticles : ${articles}\nCliente : ${nomClient} — ${client.email || ''} — ${client.phone || ''}\n` +
    `Adresse : ${adr.line1 || ''} ${adr.line2 || ''}, ${adr.postal_code || ''} ${adr.city || ''} (${adr.country || ''})\nPaiement Stripe : ${s.id}`;

  await db.prepare('INSERT INTO ventes (session, jour, total, articles, statut) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (session) DO UPDATE SET statut = ?5')
    .bind(s.id, new Date().toISOString().slice(0, 10), total, articles, 'en_cours').run();

  // les articles → les variantes CJ
  const produits = [], manquants = [];
  for (const ligne of articles.split(';').filter(Boolean)) {
    const [id, taille, n] = ligne.split('|');
    const v = VARIANTES[id];
    const vid = v && (v.unique || (v.tailles && v.tailles[taille]));
    if (vid) produits.push({ vid, quantity: Number(n) || 1, storeLineItemId: ligne.slice(0, 120) });
    else manquants.push(ligne);
  }

  const erreur = async (msg) => {
    await db.prepare('UPDATE ventes SET statut = ?2, erreur = ?3 WHERE session = ?1').bind(s.id, 'erreur', msg.slice(0, 500)).run();
    await prevenir(env, '⚠️ Vente à passer À LA MAIN chez CJ', `Le site n'a pas pu créer la commande chez CJ : ${msg}\n\n${resume}`);
    return new Response('ok');   // 200 : Stripe n'a pas à renvoyer, l'humain prend la main
  };
  if (!env.CJ_API_KEY) return erreur('clé CJ pas encore rangée dans Cloudflare');
  if (manquants.length || !produits.length) return erreur('variante CJ inconnue pour : ' + manquants.join(', '));

  const commande = {
    orderNumber: 'AN-' + s.id.slice(-24),
    shippingCountryCode: adr.country || 'FR',
    shippingCountry: 'France',
    shippingProvince: adr.state || adr.city || 'France',
    shippingCity: adr.city || '',
    shippingZip: adr.postal_code || '',
    shippingAddress: adr.line1 || '',
    shippingAddress2: adr.line2 || '',
    shippingCustomerName: nomClient,
    shippingPhone: client.phone || '',
    email: client.email || '',
    remark: 'Ambre Noire Paris',
    logisticName: LOGISTIQUE,
    fromCountryCode: 'CN',
    iossType: 3,                       // l'IOSS de CJ : la TVA d'import est réglée, la cliente ne paie rien à la porte
    payType: env.CJ_PAIEMENT === 'solde' ? 2 : 3,
    isSandbox: env.CJ_SANDBOX === '1' ? 1 : 0,   // copie de test : commande « bac à sable » chez CJ
    products: produits
  };
  let d;
  try { d = await appelCJ(env, '/shopping/order/createOrderV2', commande); }
  catch (e) { return erreur('CJ injoignable : ' + e.message); }
  if (!d || !d.result) {
    // CJ débordé : on note l'erreur et on répond 503, Stripe renverra l'avis plus tard (jusqu'à 3 jours)
    if (tropDeDemandes(d && d.message)) {
      await db.prepare('UPDATE ventes SET statut = ?2, erreur = ?3 WHERE session = ?1').bind(s.id, 'erreur', 'CJ débordé, Stripe va renvoyer').run();
      return new Response('CJ débordé, réessayer', { status: 503 });
    }
    return erreur('CJ refuse : ' + ((d && d.message) || 'sans réponse'));
  }

  const idCJ = (d.data && (d.data.orderId || d.data.orderNumber)) || '';
  await db.prepare('UPDATE ventes SET statut = ?2, cj_commande = ?3, erreur = NULL WHERE session = ?1')
    .bind(s.id, env.CJ_PAIEMENT === 'solde' ? 'payee_cj' : 'a_payer_cj', String(idCJ)).run();
  await prevenir(env,
    env.CJ_PAIEMENT === 'solde' ? '✅ Nouvelle vente — commande CJ payée' : '🛒 Nouvelle vente — va payer la commande chez CJ',
    (env.CJ_PAIEMENT === 'solde' ? 'La commande est créée et payée chez CJ.' : 'La commande est créée chez CJ. Va dans CJ > Mes commandes et clique « Payer ».') +
    `\nCommande CJ : ${idCJ}\n\n${resume}`);
  return new Response('ok');
}
