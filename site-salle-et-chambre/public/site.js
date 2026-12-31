// « node construire.mjs --final » branche les formulaires, et liens.json donne les pages de paiement.
// Tant que ce n'est pas fait, le site le dit au visiteur au lieu de faire semblant.
{
  const TROP_LOURD = 7.5e6; // la base garde 8 Mo par fichier
  const branche = (f) => Boolean(f.elements['form-name']);
  const poster = async (adresse, corps) => {
    const r = await fetch(adresse, { method: 'POST', headers: { 'X-Site': '1' }, body: corps });
    if (!r.ok) throw new Error(r.status);
  };
  // Les fichiers partent d'abord, en morceaux, puis le message qui les cite.
  const envoyer = async (f, donnees = new FormData(f)) => {
    const envoi = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
    for (const [champ, v] of [...donnees]) {
      if (!(v instanceof File)) continue;
      donnees.delete(champ);
      if (!v.size) continue;
      const lu = await new Promise((ok, non) => { const l = Object.assign(new FileReader(), { onload: () => ok(l.result), onerror: non }); l.readAsDataURL(v); });
      const texte = lu.slice(lu.indexOf(',') + 1);
      for (let n = 0; n * 9e5 < texte.length; n++) await poster(`/api/fichier?${new URLSearchParams({ envoi, champ, n, nom: v.name, type: v.type })}`, texte.slice(n * 9e5, (n + 1) * 9e5));
    }
    donnees.set('envoi', envoi);
    await poster('/api/message', donnees);
  };

  // Les photos de téléphone dépassent souvent la limite : on les réduit avant l'envoi.
  const alleger = async (fichier) => {
    if (fichier.size < 2.5e6 || !/^image\/(jpeg|png|webp)$/.test(fichier.type)) return fichier;
    const image = await createImageBitmap(fichier);
    const e = Math.min(1, 2600 / Math.max(image.width, image.height));
    const toile = Object.assign(document.createElement('canvas'), { width: image.width * e, height: image.height * e });
    const dessin = toile.getContext('2d');
    dessin.fillStyle = '#fff';
    dessin.fillRect(0, 0, toile.width, toile.height);
    dessin.drawImage(image, 0, 0, toile.width, toile.height);
    const petit = await new Promise((ok) => { toile.toBlob(ok, 'image/jpeg', 0.85); });
    return petit ? new File([petit], fichier.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : fichier;
  };

  const $ = (id) => document.getElementById(id);
  const TVA = /^FR[0-9A-Z]{2}\d{9}$/;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Rend le premier champ à corriger et le message, ou rien si tout va bien.
  const verifier = (regles) => regles.find(([, bon]) => !bon);
  const signaler = (etat, [champ, , message]) => { etat.textContent = message; champ.focus(); };

  // « en 10 jours ouvrés » devient une vraie date : « au plus tard le lundi 18 janvier ». Sans script, la durée reste affichée.
  const JOUR = 864e5;
  const utc = (a, m, j) => Date.UTC(a, m - 1, j);
  const feries = (a) => { // jours fériés en France métropolitaine ; Pâques par le calcul de Meeus
    const [n, c, u] = [a % 19, Math.floor(a / 100), a % 100];
    const h = (19 * n + c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 15) % 30;
    const l = (32 + 2 * (c % 4) + 2 * Math.floor(u / 4) - h - (u % 4)) % 7;
    const m = Math.floor((n + 11 * h + 22 * l) / 451);
    const paques = utc(a, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
    return new Set([utc(a, 1, 1), paques + JOUR, utc(a, 5, 1), utc(a, 5, 8), paques + 39 * JOUR, paques + 50 * JOUR, utc(a, 7, 14), utc(a, 8, 15), utc(a, 11, 1), utc(a, 11, 11), utc(a, 12, 25)]);
  };
  const ouvre = (t) => { const d = new Date(t); return d.getUTCDay() % 6 !== 0 && !feries(d.getUTCFullYear()).has(t); };
  const dans = (t, n) => { let reste = n; let jour = t; while (reste) { jour += JOUR; if (ouvre(jour)) reste--; } return jour; };
  const regle = document.body.dataset;
  const aujourdhui = Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()));
  for (const e of document.querySelectorAll('[data-date]')) {
    const imprime = e.dataset.date === 'cartes'; // l'imprimeur peut être fermé : on compte à partir de sa réouverture
    const fin = dans(imprime ? Math.max(aujourdhui, Date.parse(regle.reprise)) : aujourdhui, Number(regle[e.dataset.date]));
    if (fin) e.textContent = `au plus tard le ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(fin).replace(/ 1 /, ' 1er ')}`;
  }

  // Compteur maison : un nombre par jour, sans cookie, sans adresse IP et sans savoir quel restaurant regarde.
  const page = document.body.className.replace('page-', '');
  const compter = (quoi) => {
    if (!regle.compte || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
    navigator.sendBeacon('/api/compte', JSON.stringify({ quoi, d_ou: new URLSearchParams(location.search).get('v') ?? '' }));
  };
  if (regle.compte) setTimeout(() => document.visibilityState === 'visible' && compter(page), 2000); // les robots repartent avant

  const curseur = $('curseur');
  if (curseur) {
    const placer = () => curseur.parentElement.style.setProperty('--x', `${curseur.value}%`);
    curseur.addEventListener('input', placer);
    placer();
  }

  const colle = document.querySelector('.colle');
  if (colle) { // le bouton du bas s'efface quand un autre bouton d'action est à l'écran, pour ne jamais le cacher
    const vus = new Set();
    const oeil = new IntersectionObserver((es) => {
      for (const e of es) vus[e.isIntersecting ? 'add' : 'delete'](e.target);
      for (const e of document.querySelectorAll('.colle, .bulle')) e.classList.toggle('cache', vus.size > 0);
    });
    for (const e of document.querySelectorAll('.annonce .bouton, .formules .bouton, .offres .bouton, #apercu, #retour')) oeil.observe(e);
  }

  $('formulaire')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const etat = $('etat-formulaire');
    const souci = verifier([
      [$('restaurant'), $('restaurant').value.trim(), 'Il manque le nom du restaurant.'],
      [$('email'), EMAIL.test($('email').value.trim()), 'L’email n’est pas complet.'],
      [$('lien'), $('lien').value.trim() || $('carte').files.length, 'Donnez le lien de votre menu, ou ajoutez un fichier.'],
    ]);
    if (souci) { signaler(etat, souci); return; }
    if (!branche(f)) { etat.textContent = 'Le formulaire n’est pas encore branché : rien n’a été envoyé.'; return; }
    const bouton = f.querySelector('button');
    bouton.disabled = true;
    etat.textContent = 'Envoi en cours…';
    try {
      const donnees = new FormData(f);
      let poids = 0;
      for (const id of ['carte', 'logo']) {
        const [fichier] = $(id).files;
        if (!fichier) continue;
        const leger = await alleger(fichier);
        donnees.set(id, leger);
        poids += leger.size;
      }
      if (poids > TROP_LOURD) { etat.textContent = 'Vos fichiers dépassent 7,5 Mo en tout. Envoyez une photo ou un PDF plus léger.'; return; }
      await envoyer(f, donnees);
      location.href = 'merci-demande.html';
    } catch {
      etat.textContent = 'L’envoi n’a pas marché. Réessayez dans un instant.';
    } finally {
      bouton.disabled = false;
    }
  });

  $('desinscription')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const etat = $('etat-desinscription');
    const souci = verifier([[$('d-email'), EMAIL.test($('d-email').value.trim()), 'L’email n’est pas complet.']]);
    if (souci) { signaler(etat, souci); return; }
    if (!branche(f)) { etat.textContent = 'Le formulaire n’est pas encore branché : rien n’a été envoyé.'; return; }
    try {
      await envoyer(f);
      location.href = 'desinscription-faite.html';
    } catch {
      etat.textContent = 'L’envoi n’a pas marché. Répondez « stop » à notre email, ça marche aussi.';
    }
  });

  const retour = $('retour');
  if (retour) {
    const avis = () => retour.elements.avis.value;
    const montrer = () => {
      $('r-details').hidden = !avis() || avis() === 'non';
      $('r-bouton').textContent = { oui: 'Envoyer ma réponse', corrections: 'Envoyer mes corrections', non: 'Retirer ma page' }[avis()] ?? 'Envoyer ma réponse';
    };
    retour.addEventListener('change', montrer);
    montrer();
    retour.addEventListener('submit', async (e) => {
      e.preventDefault();
      const etat = $('etat-retour');
      const non = avis() === 'non';
      const souci = verifier([
        [$('r-oui'), avis(), 'Choisissez d’abord une des trois réponses.'],
        [$('r-texte'), avis() !== 'corrections' || $('r-texte').value.trim(), 'Dites-nous ce qu’il faut changer.'],
        [$('r-email'), non || EMAIL.test($('r-email').value.trim()), 'L’email n’est pas complet.'],
      ]);
      if (souci) { signaler(etat, souci); return; }
      if (!branche(retour)) { etat.textContent = 'Le formulaire n’est pas encore branché : rien n’a été envoyé.'; return; }
      const bouton = $('r-bouton');
      bouton.disabled = true;
      etat.textContent = 'Envoi en cours…';
      try {
        await envoyer(retour);
        compter(`reponse-${avis()}`);
        etat.textContent = non ? 'C’est noté : on retire cette page et on ne vous écrira plus.' : `C’est bien reçu. On vous répond par email en ${regle.retouche}.`;
      } catch {
        bouton.disabled = false;
        etat.textContent = 'L’envoi n’a pas marché. Répondez simplement à notre email, ça marche aussi.';
      }
    });
  }

  const commande = $('commande');
  if (commande) {
    const venu = new URLSearchParams(location.search).get('r'); // le nom arrive de la page du restaurant
    if (venu && !$('c-restaurant').value) $('c-restaurant').value = venu.slice(0, 80);
    const INDISPONIBLE = 'PayPal ne répond pas pour l’instant : rien n’a été débité. Choisissez « Carte » pour payer maintenant.';
    const parPaypal = () => commande.elements.paiement?.value === 'paypal';
    const montrer = () => {
      for (const d of document.querySelectorAll('[data-recap]')) d.hidden = !d.dataset.recap.split(' ').includes(commande.offre.value || 'rien');
      if ($('facturation')) $('facturation').hidden = !parPaypal(); // la page Stripe demande déjà tout ça
    };
    const choisir = () => {
      const voulu = $(`offre-${location.hash.slice(1)}`);
      if (voulu) voulu.checked = true;
      montrer();
    };
    commande.addEventListener('change', montrer);
    addEventListener('hashchange', choisir);
    choisir();

    commande.addEventListener('submit', async (e) => {
      e.preventDefault();
      const etat = $('etat-commande');
      const souci = verifier([
        [$('offre-50'), commande.offre.value, 'Choisissez d’abord une formule.'],
        [$('c-restaurant'), $('c-restaurant').value.trim(), 'Il manque le nom du restaurant.'],
        [$('c-email'), EMAIL.test($('c-email').value.trim()), 'L’email n’est pas complet.'],
        ...(parPaypal() ? [
          [$('c-societe'), $('c-societe').value.trim(), 'Il manque le nom de la société.'],
          [$('c-adresse'), $('c-adresse').value.trim(), 'Il manque l’adresse.'],
          [$('c-cp'), /^\d{5}$/.test($('c-cp').value.replace(/\s/g, '')), 'Le code postal compte 5 chiffres.'],
          [$('c-ville'), $('c-ville').value.trim(), 'Il manque la ville.'],
          [$('c-tva'), TVA.test($('c-tva').value.replace(/[\s.]/g, '').toUpperCase()), 'Le numéro de TVA commence par FR, suivi de 11 caractères.'],
        ] : []),
        [$('c-mesure'), $('c-mesure').checked, 'Cochez la case « faite sur mesure » pour continuer.'],
      ]);
      if (souci) { signaler(etat, souci); return; }
      const { lien, paypal } = commande.querySelector('[name=offre]:checked').dataset;
      if (!lien) { etat.textContent = 'Le paiement n’est pas encore ouvert : rien n’a été débité.'; return; }
      // On garde la trace de la case cochée. Si l'enregistrement échoue, le client peut quand même payer :
      // la phrase « sur mesure » est aussi écrite sur la page de paiement.
      if (branche(commande)) await envoyer(commande).catch(() => {});
      compter(`payer-${commande.offre.value}`);
      if (parPaypal()) {
        const bouton = commande.querySelector('button');
        bouton.disabled = true; // un double clic créerait deux factures
        etat.textContent = 'On prépare votre facture PayPal…';
        try {
          const r = await fetch('/api/paypal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(commande))), signal: AbortSignal.timeout(20000) });
          const { url, erreur } = await r.json();
          if (r.status !== 400 && (url || paypal)) { location.href = url || paypal; return; }
          etat.textContent = r.status === 400 ? erreur : INDISPONIBLE; // une réponse du client est à corriger
        } catch {
          if (paypal) { location.href = paypal; return; } // la facture automatique ne marche pas : le client peut payer quand même
          etat.textContent = INDISPONIBLE;
        }
        bouton.disabled = false;
        return;
      }
      const page = new URL(lien);
      const nom = $('c-restaurant').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
      page.searchParams.set('prefilled_email', $('c-email').value.trim());
      if (nom) page.searchParams.set('client_reference_id', nom.slice(0, 200));
      page.searchParams.set('locale', 'fr');
      location.href = page.href;
    });
  }
}
