// Crée la facture PayPal d'une commande et rend la page où le client la paie. PayPal la lui envoie aussi par email.
// Les clés sont dans les réglages de l'hébergeur (PAYPAL_ID, PAYPAL_SECRET), jamais ici.
import o from '../offres.json' with { type: 'json' };
import s from '../societe.prive.json' with { type: 'json' };

const API = process.env.PAYPAL_URL ?? 'https://api-m.paypal.com';
const repondre = (corps, status = 200) => Response.json(corps, { status, headers: { 'cache-control': 'no-store' } });
const texte = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// FR, une clé de 2 caractères, puis le SIREN. Quand la clé est en chiffres, elle se calcule à partir du SIREN.
export const tvaValide = (tva) => {
  const [, cle, siren] = tva.match(/^FR([0-9A-Z]{2})(\d{9})$/) ?? [];
  return Boolean(cle) && (/\D/.test(cle) || (12 + 3 * (siren % 97)) % 97 === Number(cle));
};

const paypal = async (chemin, jeton, corps) => {
  const r = await fetch(`${API}${chemin}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(corps),
    signal: AbortSignal.timeout(8000),
  });
  const reponse = await r.json();
  if (!r.ok) throw new Error(`${chemin} ${r.status} ${reponse.name} ${JSON.stringify(reponse.details ?? '').slice(0, 500)}`);
  return reponse;
};

const ouvrir = async () => {
  const r = await fetch(`${API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${process.env.PAYPAL_ID}:${process.env.PAYPAL_SECRET}`)}` },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`connexion ${r.status}`);
  return (await r.json()).access_token;
};

export default async (requete) => {
  if (requete.method !== 'POST' || requete.headers.get('origin') !== new URL(requete.url).origin) return repondre({ erreur: 'Demande refusée.' }, 403);
  const d = await requete.json().catch(() => ({}));
  const offre = ['digitale', '50', '100'].includes(d.offre) && o.offres[d.offre]; // le prix vient d'ici, jamais du navigateur
  const c = { restaurant: texte(d.restaurant, 200), societe: texte(d.societe, 200), adresse: texte(d.adresse, 200), ville: texte(d.ville, 100), email: texte(d.email, 200) };
  const tva = texte(d.tva, 30).replace(/[\s.]/g, '').toUpperCase();
  const codePostal = texte(d.code_postal, 10).replace(/\s/g, '');
  if (!offre || Object.values(c).some((v) => !v) || !/^\d{5}$/.test(codePostal) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) return repondre({ erreur: 'Il manque une information. Vérifiez vos réponses.' }, 400);
  if (!tvaValide(tva)) return repondre({ erreur: 'Ce numéro de TVA n’est pas valable. Vérifiez-le.' }, 400);

  const client = { business_name: c.societe, address: { address_line_1: c.adresse, admin_area_2: c.ville, postal_code: codePostal, country_code: 'FR' } };
  try {
    if (!process.env.PAYPAL_ID || !process.env.PAYPAL_SECRET) throw new Error('clés absentes');
    const jeton = await ouvrir();
    const facture = await paypal('/v2/invoicing/invoices', jeton, {
      detail: {
        currency_code: 'EUR',
        payment_term: { term_type: 'DUE_ON_RECEIPT' },
        memo: `Restaurant : ${c.restaurant}`,
        note: `Numéro de TVA du client : ${tva}. ${offre.digital ? 'Votre carte digitale est en ligne' : 'Vos cartes arrivent'} en ${o.delais[offre.digital ? 'digitale' : 'livraison']} après votre accord écrit et le paiement. Une carte faite sur mesure ne peut pas être reprise.`,
        terms_and_conditions: `Autoliquidation : TVA due par le client, article 283, 1 du Code général des impôts. À payer en totalité à la commande, sans escompte. Retard de paiement : taux de la Banque centrale européenne majoré de 10 points et indemnité forfaitaire de 40 €. ${s.nom_legal}, ${s.forme}, n° ${s.numero}, ${s.adresse}.`,
      },
      invoicer: { business_name: `${o.marque} (${s.nom_legal})`, website: requete.headers.get('origin') },
      primary_recipients: [{ billing_info: { ...client, email_address: c.email, additional_info: `TVA ${tva}`, language: 'fr-FR' }, shipping_info: client }],
      items: [{ name: offre.digital ? `${offre.nom} de restaurant, en ligne ${o.en_ligne}, avec son QR code` : `${offre.nom} de restaurant A4, mise en page et livraison comprises`, quantity: '1', unit_amount: { currency_code: 'EUR', value: offre.ht.toFixed(2) } }],
      configuration: { allow_tip: false, partial_payment: { allow_partial_payment: false } },
    });
    const envoi = await paypal(`/v2/invoicing/invoices/${facture.id}/send`, jeton, { send_to_recipient: true, send_to_invoicer: true });
    const url = [envoi.href, facture.detail?.metadata?.recipient_view_url].find((u) => /^https:\/\/www\.paypal\.com\//.test(u ?? ''));
    if (!url) throw new Error(`pas de page de paiement pour ${facture.id}`);
    return repondre({ url });
  } catch (e) {
    console.error('PayPal :', e.message); // visible dans les journaux de l'hébergeur, sans données du client
    return repondre({ erreur: 'Facture automatique indisponible.' }, 502); // le site envoie alors le client vers le lien de paiement simple
  }
};

export const config = { path: '/api/paypal', rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
