import { recevoir } from '../../fonctions/messages.mjs';

export const onRequest = ({ request, env }) => recevoir(request, env.BASE);
