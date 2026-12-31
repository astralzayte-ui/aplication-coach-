// Compteur maison : combien de fois chaque sorte de page est ouverte, jour par jour. Rien d'autre n'est gardé.
// La base garde un nombre par jour, sorte de page et provenance. Ni adresse IP, ni cookie, ni nom de restaurant.
export const QUOI = new Set(['index', 'restaurant', 'commande', 'merci', 'merci-demande', 'qui-sommes-nous', 'desinscription-faite', 'payer-digitale', 'payer-50', 'payer-100', 'reponse-oui', 'reponse-corrections', 'reponse-non']);
const D_OU = new Set(['', 'a', 'b', 'insta', 'tiktok']); // objet A ou B du mail, réseaux sociaux

export const compter = async (requete, ranger, maintenant = new Date()) => {
  if (requete.method !== 'POST') return new Response('', { status: 405 });
  const texte = await requete.text();
  if (texte.length > 200) return new Response('', { status: 413 });
  let recu;
  try { recu = JSON.parse(texte) ?? {}; } catch { return new Response('', { status: 400 }); }
  if (!QUOI.has(recu.quoi)) return new Response('', { status: 400 });
  const jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant);
  await ranger(jour, recu.quoi, D_OU.has(recu.d_ou) && recu.d_ou ? recu.d_ou : 'direct');
  return new Response(null, { status: 204 });
};
