/* AMBRE NOIRE — le paiement par carte (Stripe Checkout).
   Le panier envoie : [{ nom, taille, n }]. Les PRIX viennent d'ici (lib/catalogue.js),
   jamais du navigateur : personne ne peut payer 1 € un article à 44,90 €.

   La clé Stripe est rangée dans Cloudflare (STRIPE_KEY), jamais dans le code.
   C'est une clé RESTREINTE : elle ne peut que créer une page de paiement,
   jamais rembourser, virer ou sortir de l'argent. */
import { CATALOGUE, LIVRAISON, PLAFOND } from '../../lib/catalogue.js';

const reponse = (corps, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_KEY) return reponse({ erreur: 'paiement_pas_branche' }, 503);

  let d;
  try { d = await request.json(); } catch { return reponse({ erreur: 'panier_illisible' }, 400); }
  const art = Array.isArray(d.articles) ? d.articles.slice(0, 30) : [];
  if (!art.length) return reponse({ erreur: 'panier_vide' }, 400);

  // chaque ligne est vérifiée : produit connu, taille qui existe, quantité raisonnable
  const lignes = [];
  let sousTotal = 0;
  for (const a of art) {
    const p = CATALOGUE[String(a.nom || '')];
    const n = Math.floor(Number(a.n));
    const taille = String(a.taille || '').replace(/[^\w ]/g, '').slice(0, 8);
    if (!p || !(n >= 1 && n <= 10)) return reponse({ erreur: 'article_inconnu' }, 400);
    if (p.tailles.length && !p.tailles.includes(taille)) return reponse({ erreur: 'taille_inconnue' }, 400);
    lignes.push({ p, n, taille });
    sousTotal += p.prix * n;
  }

  // le plafond du lancement (validé le 23/11) : pas plus de 100 € d'articles par commande
  if (PLAFOND && sousTotal > PLAFOND + 0.001) return reponse({ erreur: 'plafond', plafond: PLAFOND }, 400);

  const base = new URL(request.url).origin;
  const f = new URLSearchParams();
  f.append('mode', 'payment');
  f.append('locale', 'fr');
  f.append('success_url', base + '/merci.html?commande={CHECKOUT_SESSION_ID}');
  f.append('cancel_url', base + '/index.html?panier=1');
  f.append('shipping_address_collection[allowed_countries][0]', 'FR');
  f.append('phone_number_collection[enabled]', 'true');
  f.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
  f.append('shipping_options[0][shipping_rate_data][display_name]', 'Livraison en France (6 à 15 jours)');
  f.append('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(Math.round(LIVRAISON * 100)));
  f.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'eur');
  f.append('custom_text[submit][message]',
    'En payant, tu acceptes nos conditions générales de vente. Vendeur : Onyx Street Wear LLC (Ambre Noire Paris).');
  lignes.forEach((l, i) => {
    f.append(`line_items[${i}][quantity]`, String(l.n));
    f.append(`line_items[${i}][price_data][currency]`, 'eur');
    f.append(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.p.prix * 100)));
    f.append(`line_items[${i}][price_data][product_data][name]`, l.p.nom + (l.taille ? ' — taille ' + l.taille : ''));
  });
  // ce qu'il faudra commander chez CJ, gardé avec le paiement (id|taille|quantité)
  f.append('metadata[articles]', lignes.map(l => `${l.p.id}|${l.taille}|${l.n}`).join(';').slice(0, 490));
  if (d.v) f.append('metadata[video]', String(d.v).replace(/[^\w-]/g, '').slice(0, 40));

  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.STRIPE_KEY, 'content-type': 'application/x-www-form-urlencoded' },
    body: f
  });
  const s = await r.json().catch(() => ({}));
  if (!r.ok || !s.url) {
    console.log('stripe refuse', r.status, s && s.error && s.error.message);
    return reponse({ erreur: 'stripe', detail: s && s.error && s.error.code || r.status }, 502);
  }
  return reponse({ url: s.url });
}
