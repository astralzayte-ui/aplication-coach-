import commander from '../../fonctions/paypal.mjs';
import { tropVite } from '../../fonctions/messages.mjs';

// 10 factures par minute au plus. Au-delà, le site envoie le client vers le lien PayPal simple.
export const onRequest = async ({ request, env }) => (await tropVite(env.BASE, 'paypal', 10) ? Response.json({ erreur: 'Trop de demandes.' }, { status: 429 }) : commander(request, env));
