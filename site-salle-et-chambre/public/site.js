// Les adresses de paiement et de réception se remplissent ici, au moment du branchement.
// Tant qu'elles sont vides, le site le dit au visiteur au lieu de faire semblant.
{
  const PAIEMENT = { 50: '', 100: '' }; // adresses des pages de paiement
  const RECEPTION = ''; // adresse qui reçoit les demandes d'aperçu

  const $ = (id) => document.getElementById(id);

  const curseur = $('curseur');
  const placer = () => curseur.parentElement.style.setProperty('--x', `${curseur.value}%`);
  curseur.addEventListener('input', placer);
  placer();

  for (const b of document.querySelectorAll('[data-formule]')) {
    b.addEventListener('click', () => {
      const adresse = PAIEMENT[b.dataset.formule];
      if (adresse) { location.href = adresse; return; }
      $('etat-paiement').textContent = 'Le paiement en ligne n’est pas encore ouvert. Vous pouvez déjà demander votre aperçu gratuit, plus bas.';
    });
  }

  $('formulaire').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const etat = $('etat-formulaire');
    if (!RECEPTION) { etat.textContent = 'Le formulaire n’est pas encore branché : rien n’a été envoyé.'; return; }
    try {
      const r = await fetch(RECEPTION, { method: 'POST', body: new FormData(f) });
      if (!r.ok) throw new Error(r.status);
      f.reset();
      etat.textContent = 'C’est noté. Vous recevrez votre aperçu par email.';
    } catch {
      etat.textContent = 'L’envoi n’a pas marché. Réessayez dans un instant.';
    }
  });
}
