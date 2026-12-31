// Reçoit les quatre formulaires du site et leurs fichiers, et les range dans la base.
// Un message qui ressemble à celui d'un robot est gardé aussi, avec une marque : rien n'est jeté en silence.
const CHAMPS = {
  formulaire: ['restaurant', 'email', 'lien', 'telephone'],
  commande: ['offre', 'restaurant', 'email', 'paiement', 'societe', 'adresse', 'code_postal', 'ville', 'tva', 'sur_mesure'],
  retour: ['restaurant', 'page', 'avis', 'message', 'email'],
  desinscription: ['email'],
};
const FICHIERS = ['carte', 'logo'];
const ENVOI = /^[0-9a-f]{32}$/;
const MORCEAU = 9e5; // une case de la base contient 2 Mo au plus
const MORCEAUX = 12; // par fichier, soit 8 Mo
const PLEIN = 400; // la base gratuite contient 500 Mo
const rien = (status) => new Response(null, { status });
const ailleurs = (requete) => (requete.headers.get('origin') ?? new URL(requete.url).origin) !== new URL(requete.url).origin;

// Au plus « max » demandes par minute, tous visiteurs confondus : aucune adresse IP n'est gardée.
export const tropVite = async (base, quoi, max, maintenant = new Date()) => {
  const minute = maintenant.toISOString().slice(0, 16);
  const { nombre } = await base.prepare('INSERT INTO freins (cle, recu, nombre) VALUES (?, ?, 1) ON CONFLICT (cle) DO UPDATE SET nombre = nombre + 1 RETURNING nombre').bind(`${quoi}/${minute}`, minute).first();
  if (nombre === 1) await base.prepare('DELETE FROM freins WHERE recu < ?').bind(minute.slice(0, 10)).run();
  return nombre > max;
};

export const recevoir = async (requete, base, maintenant = new Date()) => {
  if (requete.method !== 'POST') return rien(405);
  if (ailleurs(requete)) return rien(403);
  const f = await requete.formData().catch(() => null);
  const formulaire = f?.get('form-name');
  if (!Object.hasOwn(CHAMPS, formulaire ?? '')) return rien(400);
  if (await tropVite(base, 'message', 30, maintenant)) return rien(429);

  const champs = {};
  for (const c of CHAMPS[formulaire]) {
    const v = f.get(c);
    if (typeof v === 'string' && v.trim()) champs[c] = v.trim().slice(0, c === 'message' ? 5000 : 500);
  }
  // Sans script, le navigateur joint le fichier ici : on garde au moins son nom, pour le redemander.
  for (const c of FICHIERS) if (f.get(c)?.name) champs[c] = `${f.get(c).name.slice(0, 200)} (fichier à redemander)`;
  if (!Object.keys(champs).length) return rien(400);

  const envoi = ENVOI.test(f.get('envoi') ?? '') ? f.get('envoi') : crypto.randomUUID().replaceAll('-', '');
  await base.prepare('INSERT INTO messages (id, recu, formulaire, robot, champs) VALUES (?, ?, ?, ?, ?)').bind(envoi, maintenant.toISOString(), formulaire, f.get('site-web') ? 1 : 0, JSON.stringify(champs)).run();
  // Un fichier dont le message n'est jamais arrivé ne sert à rien : effacé après un jour.
  await base.prepare('DELETE FROM fichiers WHERE recu < ? AND envoi NOT IN (SELECT id FROM messages)').bind(new Date(maintenant - 864e5).toISOString()).run();
  if (requete.headers.get('x-site')) return rien(204);
  return new Response(null, { status: 303, headers: { Location: formulaire === 'desinscription' ? '/desinscription-faite' : '/merci-demande' } });
};

// Un fichier arrive avant son message, en morceaux de texte (base64) numérotés.
export const deposer = async (requete, base, maintenant = new Date()) => {
  if (requete.method !== 'POST') return rien(405);
  if (ailleurs(requete)) return rien(403);
  const q = new URL(requete.url).searchParams;
  const [envoi, champ, n] = [q.get('envoi') ?? '', q.get('champ'), Number(q.get('n') ?? NaN)];
  if (!ENVOI.test(envoi) || !FICHIERS.includes(champ) || !Number.isInteger(n) || n < 0 || n >= MORCEAUX) return rien(400);
  if (Number(requete.headers.get('content-length') ?? 0) > MORCEAU) return rien(413);
  if (await tropVite(base, 'fichier', 60, maintenant)) return rien(429);
  const morceau = await requete.text();
  if (morceau.length > MORCEAU) return rien(413);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(morceau)) return rien(400);
  if ((await base.prepare('SELECT COUNT(*) AS nombre FROM fichiers').first()).nombre >= PLEIN) return rien(507);
  await base.prepare('INSERT INTO fichiers (envoi, champ, n, nom, type, recu, morceau) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(envoi, champ, n, (q.get('nom') ?? '').slice(0, 200), (q.get('type') ?? '').slice(0, 100), maintenant.toISOString(), morceau).run();
  return rien(204);
};
