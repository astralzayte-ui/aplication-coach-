import { deposer } from '../../fonctions/messages.mjs';

export const onRequest = ({ request, env }) => deposer(request, env.BASE);
