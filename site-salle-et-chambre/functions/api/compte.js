import { compter } from '../../fonctions/compte.mjs';

export const onRequest = ({ request, env }) => compter(request, (...visite) => env.BASE.prepare('INSERT INTO visites (jour, quoi, d_ou, nombre) VALUES (?, ?, ?, 1) ON CONFLICT (jour, quoi, d_ou) DO UPDATE SET nombre = nombre + 1').bind(...visite).run());
