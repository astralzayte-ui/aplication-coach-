"""Le lien : une entreprise, ses indices, le produit TeemDrop, puis le droit d'écrire.

À chaque cycle de Sellbird :

1. ``analyser_sites`` lit les nouvelles entreprises et note chaque indice trouvé ;
2. ``publier_offres`` donne au rédacteur UNE offre par entreprise, seulement si
   le produit est validé et toujours à jour, et au plus 100 entreprises par type ;
3. ``regle_envoi`` retient tout mail de prospection vers une entreprise sans offre.

Un site illisible n'est pas un site sans besoin : il est noté à part et relu plus tard.
"""

from __future__ import annotations

import asyncio
import json
import logging
from collections import Counter
from datetime import date, datetime, timezone

import aiosqlite

from sellbird_teemdrop.besoins import PAR_CODE, PAR_TYPE, TYPE_DE, TYPES
from sellbird_teemdrop.produits import Produits, ProduitValide
from sellbird_teemdrop.site import SiteIllisible, lire_indices

logger = logging.getLogger("sellbird.teemdrop")

LU, BESOIN, OFFRE = "TEEMDROP_SITE_LU", "TEEMDROP_BESOIN", "TEEMDROP_OFFRE"
TYPE_SIGNAL = "besoin possible"
RELIRE_JOURS, REESSAYER_JOURS = 90, 7
PAR_CYCLE = 20
EN_PARALLELE = 5
SECONDES_PAR_SITE = 25

_SIGNAUX = (
    (LU, "Site lu pour TeemDrop", "num", "Le site a été lu (1) ou n'a pas pu l'être (0)."),
    (BESOIN, "Besoin possible vu sur le site", "text",
     "Un indice écrit sur leur site, relié à un type de produit TeemDrop. Un indice, pas une preuve."),
    (OFFRE, "Produit TeemDrop proposé", "text",
     "Le produit validé que le mail propose. Sans lui, aucun mail de prospection ne part."),
)


async def declarer_signaux(state) -> None:
    for code, label, genre, description in _SIGNAUX:
        await state.upsert_signal_code(
            code, label=label, description=description, category="profile", value_type=genre,
            collector="teemdrop", cost_note="gratuit", status="confirmed")


async def _lignes(state, sql: str, params=()) -> list[dict]:
    async with state._connect() as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(sql, params) as curseur:
            return [dict(r) for r in await curseur.fetchall()]


async def a_lire(state, limite: int = PAR_CYCLE) -> list[dict]:
    """Entreprises avec un site, jamais lues, ou dont la lecture est à refaire."""
    return await _lignes(state, """
        SELECT c.id, c.name, COALESCE(NULLIF(c.website, ''), c.domain) AS site
        FROM companies c
        WHERE COALESCE(NULLIF(c.website, ''), c.domain, '') != ''
          AND NOT EXISTS (
            SELECT 1 FROM observations o
            WHERE o.company_id = c.id AND o.signal_code = ?
              AND datetime(o.observed_at) > datetime('now',
                  CASE WHEN o.value_num = 1 THEN ? ELSE ? END))
        ORDER BY c.created_at LIMIT ?""",
        (LU, f"-{RELIRE_JOURS} days", f"-{REESSAYER_JOURS} days", limite))


async def analyser_sites(state, client, limite: int = PAR_CYCLE) -> int:
    """Lit les sites en attente. Rend le nombre d'indices trouvés."""
    places = asyncio.Semaphore(EN_PARALLELE)

    async def une(entreprise: dict) -> list[dict]:
        base = {"company_id": entreprise["id"], "collector": "teemdrop"}
        async with places:
            try:
                indices = await asyncio.wait_for(
                    lire_indices(client, entreprise["site"]), SECONDES_PAR_SITE)
            except (SiteIllisible, asyncio.TimeoutError) as e:
                raison = str(e) or "site trop lent"
                return [{**base, "signal_code": LU, "value_num": 0, "value_text": raison}]
        return [{**base, "signal_code": LU, "value_num": 1}] + [
            {**base, "signal_code": BESOIN, "evidence_url": i.url,
             "value_text": json.dumps({"besoin": i.besoin.code, "extrait": i.extrait},
                                      ensure_ascii=False)}
            for i in indices]

    resultats = await asyncio.gather(*(une(e) for e in await a_lire(state, limite)))
    lignes = [ligne for r in resultats for ligne in r]
    await state.add_observations(lignes)
    return sum(1 for ligne in lignes if ligne["signal_code"] == BESOIN)


async def besoins_vus(state, company_id: str = "") -> dict[str, dict[str, dict]]:
    """{entreprise: {besoin: {"extrait", "url"}}}, d'après la dernière lecture du site."""
    filtre = "AND o.company_id = ?" if company_id else ""
    lignes = await _lignes(state, f"""
        SELECT o.company_id, o.value_text, o.evidence_url FROM observations o
        WHERE o.signal_code = ? {filtre}
          AND o.observed_at >= COALESCE((SELECT MAX(l.observed_at) FROM observations l
                WHERE l.company_id = o.company_id AND l.signal_code = ? AND l.value_num = 1), '')
        ORDER BY o.observed_at""", (BESOIN, *([company_id] if company_id else []), LU))
    vus: dict[str, dict[str, dict]] = {}
    for ligne in lignes:
        d = json.loads(ligne["value_text"])
        if d.get("besoin") in PAR_CODE:
            vus.setdefault(ligne["company_id"], {})[d["besoin"]] = {
                "extrait": d.get("extrait", ""), "url": ligne["evidence_url"]}
    return vus


def choisir(vus: dict[str, dict], proposables: dict[str, ProduitValide], servies: Counter) -> str | None:
    """Une seule offre par entreprise : celle du type le moins servi, pour que
    les types avancent ensemble, tant qu'il lui reste de la place."""
    candidats = []
    for rang, (nom, codes) in enumerate(TYPES):
        code = next((c for c in codes if c in vus and c in proposables), None)
        if code and servies[nom] < PAR_TYPE:
            candidats.append((servies[nom], rang, code))
    return min(candidats)[2] if candidats else None


async def joignables(state) -> dict[str, bool]:
    """{entreprise qui a une adresse email utilisable: a-t-elle déjà reçu un mail ?}"""
    lignes = await _lignes(state, """
        SELECT p.company_id, MAX(EXISTS (SELECT 1 FROM outbox x WHERE x.prospect_id = p.id
               AND x.status IN ('sent', 'sending'))) AS ecrit
        FROM prospects p
        WHERE p.company_id != '' AND p.email != '' AND COALESCE(p.email_status, '') != 'invalid'
        GROUP BY p.company_id""")
    return {ligne["company_id"]: bool(ligne["ecrit"]) for ligne in lignes}


async def offres_par_type(state) -> Counter:
    """Les places prises dans chaque type. Une adresse morte rend la sienne."""
    lignes = await _lignes(state, """
        SELECT company_id, value_text FROM observations WHERE signal_code = ?
        ORDER BY observed_at, rowid""", (OFFRE,))
    derniere = {ligne["company_id"]: json.loads(ligne["value_text"])["besoin"] for ligne in lignes}
    vivantes = await joignables(state)
    return Counter(TYPE_DE.get(code, "") for cid, code in derniere.items() if cid in vivantes)


def phrase(code: str, preuve: dict, produit: ProduitValide) -> str:
    """Ce que le rédacteur reçoit. Il écrit le mail à partir de ces faits seulement."""
    return (f"{PAR_CODE[code].constat} Phrase lue sur {preuve['url']} : « {preuve['extrait']} ». "
            f"Produit à proposer : {produit.offre()}. C'est un indice, pas une preuve : "
            "demander s'ils en ont l'usage, ne jamais affirmer qu'ils en manquent.")


async def offre_en_cours(state, company_id: str) -> dict | None:
    lignes = await _lignes(state, """
        SELECT value_text FROM observations WHERE company_id = ? AND signal_code = ?
        ORDER BY observed_at DESC, rowid DESC LIMIT 1""", (company_id, OFFRE))
    return json.loads(lignes[0]["value_text"]) if lignes else None


async def _poser_signal(state, company_id: str, detail: str) -> None:
    """Notre signal passe en premier : le rédacteur ne lit que les trois premiers."""
    async with state._connect() as db:
        async with db.execute("SELECT signals_json FROM companies WHERE id = ?", (company_id,)) as c:
            ligne = await c.fetchone()
        try:
            signaux = json.loads((ligne and ligne[0]) or "[]")
        except ValueError:
            signaux = []
        autres = [s for s in signaux if isinstance(s, dict) and s.get("type") != TYPE_SIGNAL]
        nouveau = {"type": TYPE_SIGNAL, "detail": detail,
                   "found_at": datetime.now(timezone.utc).date().isoformat()}
        await db.execute("UPDATE companies SET signals_json = ? WHERE id = ?",
                         (json.dumps([nouveau, *autres], ensure_ascii=False), company_id))
        # Un mail écrit avant cette offre donne un autre prix ou un autre produit :
        # il est annulé, et réécrit si rien n'est encore parti.
        await db.execute("""
            UPDATE outbox SET status = 'cancelled', error = 'offre TeemDrop changée'
            WHERE kind = 'sequence' AND status IN ('pending_review', 'approved')
              AND prospect_id IN (SELECT id FROM prospects WHERE company_id = ?)""", (company_id,))
        # no_tip : écartés faute de sujet (writer.require_tip), ils en ont un maintenant.
        await db.execute("""
            UPDATE prospects SET status = 'new' WHERE company_id = ? AND status IN ('no_tip', 'queued')
              AND NOT EXISTS (SELECT 1 FROM outbox x WHERE x.prospect_id = prospects.id
                              AND x.status IN ('sent', 'sending'))""", (company_id,))
        await db.commit()


async def publier_offres(state, produits: Produits, aujourdhui: date | None = None) -> int:
    proposables = produits.proposables(aujourdhui)
    contacts, servies = await joignables(state), await offres_par_type(state)
    publiees = 0
    for company_id, vus in (await besoins_vus(state)).items():
        if company_id not in contacts:
            continue
        # Une offre déjà donnée ne change que si elle n'est plus vraie.
        en_cours = await offre_en_cours(state, company_id)
        if en_cours and _tenue(en_cours, proposables):
            continue
        ancien = en_cours["besoin"] if en_cours else ""
        if ancien in vus and ancien in proposables:
            code = ancien                      # même produit, nouveau prix : la place est déjà prise
        elif contacts[company_id]:
            continue                           # déjà contactée : on ne change pas de sujet
        else:
            code = choisir(vus, proposables, servies)
        if code is None:
            continue
        if code != ancien:
            servies[TYPE_DE.get(ancien, "")] -= 1
            servies[TYPE_DE[code]] += 1
        offre = {"besoin": code, "offre": proposables[code].offre()}
        await _poser_signal(state, company_id, phrase(code, vus[code], proposables[code]))
        await state.add_observation(OFFRE, company_id=company_id, collector="teemdrop",
                                    value_text=json.dumps(offre, ensure_ascii=False),
                                    evidence_url=vus[code]["url"])
        publiees += 1
    return publiees


def _tenue(offre: dict, proposables: dict[str, ProduitValide]) -> bool:
    produit = proposables.get(offre.get("besoin", ""))
    return produit is not None and produit.offre() == offre.get("offre")


def regle_envoi(produits: Produits):
    """Aucun mail de prospection sans offre vraie au moment où il part."""
    async def regle(check):
        from sellbird.send_hooks import Hold
        if not check.cold:
            return None
        # Une adresse de personne devinée relève d'autres règles : jamais ici.
        if not getattr(check.prospect, "is_company_inbox", False):
            return Hold("ce n'est pas l'adresse générale de l'entreprise")
        company_id = getattr(check.prospect, "company_id", "") or ""
        offre = await offre_en_cours(check.state, company_id) if company_id else None
        if offre is None:
            return Hold("aucun produit TeemDrop validé pour cette entreprise")
        if not _tenue(offre, produits.proposables()):
            return Hold(f"prix, délai ou stock à revérifier ({offre.get('besoin')})")
        return None
    return regle


async def demande(state) -> Counter:
    """Combien d'entreprises montrent chaque besoin."""
    compte = Counter()
    for vus in (await besoins_vus(state)).values():
        for code in vus:
            compte[code] += 1
    return compte
