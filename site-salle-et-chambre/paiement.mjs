// Usage : NODE_USE_ENV_PROXY=1 node paiement.mjs https://le-domaine.com
// Crée les pages de paiement Stripe à partir d'offres.json et les écrit dans liens.json.
// Une page déjà créée au même prix est gardée. Si le prix change, elle est remplacée et l'ancienne est fermée.
// La clé n'est jamais ici : elle est ajoutée par le coffre de l'environnement.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = async (f) => JSON.parse(await readFile(path.join(ICI, f), 'utf8'));
const API = process.env.STRIPE_URL ?? 'https://api.stripe.com';
const FICHIER = process.env.LIENS ?? path.join(ICI, 'liens.json');

const site = new URL(process.argv[2] ?? '').origin;
if (!site.startsWith('https://')) throw new Error('Donnez l’adresse du site en https.');
const [o, s, liens] = [await lire('offres.json'), await lire('societe.prive.json'), JSON.parse(await readFile(FICHIER, 'utf8'))];

// { a: { b: 1 }, c: ['x'] } → a[b]=1 & c[0]=x, le format attendu par Stripe
const aplatir = (v, cle = '') => (typeof v === 'object'
  ? Object.entries(v).flatMap(([k, w]) => aplatir(w, cle ? `${cle}[${k}]` : k))
  : [[cle, String(v)]]);
const stripe = async (chemin, corps) => {
  const r = await fetch(`${API}/v1/${chemin}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer sk_test_123', 'Stripe-Version': '2026-12-16.endive' },
    body: new URLSearchParams(aplatir(corps)),
  });
  const reponse = await r.json();
  if (!r.ok) throw new Error(`${chemin} : ${reponse.error?.message ?? r.status}`);
  return reponse;
};

const SUR_MESURE = 'Cette carte est faite sur mesure et ne peut pas être reprise.';
for (const [k, offre] of Object.entries(o.offres)) {
  const ancien = liens.stripe[k];
  if (ancien?.ht === offre.ht && ancien.site === site) { console.log(`${offre.nom} : déjà prêt`); continue; }
  if (ancien?.ht === offre.ht) { // même prix, autre adresse de site : la page de paiement garde son lien
    await stripe(`payment_links/${ancien.id}`, { after_completion: { type: 'redirect', redirect: { url: `${site}/merci` } } });
    ancien.site = site;
    await writeFile(FICHIER, `${JSON.stringify(liens, null, 2)}\n`);
    console.log(`${offre.nom} : retour vers ${site}`);
    continue;
  }

  const prix = await stripe('prices', {
    currency: 'eur', unit_amount: Math.round(offre.ht * 100), tax_behavior: 'exclusive',
    product_data: { name: offre.digital ? `${offre.nom} de restaurant, en ligne ${o.en_ligne}, avec son QR code` : `${offre.nom} de restaurant A4, mise en page et livraison comprises` },
  });
  const lien = await stripe('payment_links', {
    line_items: [{ price: prix.id, quantity: 1 }],
    payment_method_types: ['card'], // comprend Apple Pay et Google Pay
    billing_address_collection: 'required',
    // Le livreur a besoin d'un téléphone : sans lui, un colis bloqué ne se rattrape pas.
    ...(offre.digital ? {} : { shipping_address_collection: { allowed_countries: ['FR'] }, phone_number_collection: { enabled: true } }),
    tax_id_collection: { enabled: true, required: 'if_supported' },
    custom_text: { submit: { message: `${SUR_MESURE} ${offre.digital ? 'Mise en ligne' : 'Livraison'} en ${o.delais[offre.digital ? 'digitale' : 'livraison']}.` } },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        description: `Votre commande est enregistrée. ${offre.digital ? 'Votre carte digitale est en ligne' : 'Vos cartes arrivent'} en ${o.delais[offre.digital ? 'digitale' : 'livraison']} après votre accord écrit et le paiement.`,
        footer: `Autoliquidation : TVA due par le client, article 283, 1 du Code général des impôts. Payé en totalité à la commande, sans escompte. Retard de paiement : taux de la Banque centrale européenne majoré de 10 points et indemnité forfaitaire de 40 €. ${s.nom_legal}, ${s.forme}, n° ${s.numero}, ${s.adresse}.`,
      },
    },
    after_completion: { type: 'redirect', redirect: { url: `${site}/merci` } },
  });
  liens.stripe[k] = { url: lien.url, id: lien.id, ht: offre.ht, site };
  await writeFile(FICHIER, `${JSON.stringify(liens, null, 2)}\n`); // écrit tout de suite, pour ne pas créer deux fois
  if (ancien) await stripe(`payment_links/${ancien.id}`, { active: false });
  console.log(`${offre.nom} : ${lien.url}`);
}
