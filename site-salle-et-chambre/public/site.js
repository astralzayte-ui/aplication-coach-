// Les adresses de paiement et de réception se remplissent ici, au moment du branchement.
// Tant qu'elles sont vides, le site le dit au visiteur au lieu de faire semblant.
{
  const PAIEMENT = ''; // adresse qui prépare le paiement et renvoie { url }
  const RECEPTION = ''; // adresse qui reçoit les demandes d'aperçu

  const $ = (id) => document.getElementById(id);
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Rend le premier champ à corriger et le message, ou rien si tout va bien.
  const verifier = (regles) => regles.find(([, bon]) => !bon);
  const signaler = (etat, [champ, , message]) => { etat.textContent = message; champ.focus(); };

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
      colle.classList.toggle('cache', vus.size > 0);
    });
    for (const e of document.querySelectorAll('.annonce .bouton, .formules .bouton, #apercu')) oeil.observe(e);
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
    if (!RECEPTION) { etat.textContent = 'Le formulaire n’est pas encore branché : rien n’a été envoyé.'; return; }
    try {
      const r = await fetch(RECEPTION, { method: 'POST', body: new FormData(f) });
      if (!r.ok) throw new Error(r.status);
      f.reset();
      etat.textContent = 'C’est noté. Votre aperçu arrive par email.';
    } catch {
      etat.textContent = 'L’envoi n’a pas marché. Réessayez dans un instant.';
    }
  });

  const commande = $('commande');
  if (commande) {
    const montrer = () => {
      for (const d of document.querySelectorAll('[data-recap]')) d.hidden = d.dataset.recap !== commande.offre.value;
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
        [$('c-restaurant'), $('c-restaurant').value.trim(), 'Il manque le nom du restaurant.'],
        [$('c-email'), EMAIL.test($('c-email').value.trim()), 'L’email n’est pas complet.'],
        [$('c-mesure'), $('c-mesure').checked, 'Cochez la case « faite sur mesure » pour continuer.'],
      ]);
      if (souci) { signaler(etat, souci); return; }
      if (!PAIEMENT) { etat.textContent = 'Le paiement n’est pas encore ouvert : rien n’a été débité.'; return; }
      try {
        const r = await fetch(PAIEMENT, { method: 'POST', body: new FormData(commande) });
        if (!r.ok) throw new Error(r.status);
        location.href = (await r.json()).url;
      } catch {
        etat.textContent = 'Le paiement n’a pas pu s’ouvrir. Rien n’a été débité, réessayez dans un instant.';
      }
    });
  }
}
