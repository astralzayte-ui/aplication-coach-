"""Le branchement dans Sellbird : commande, étape de cycle et règle d'envoi."""

from __future__ import annotations

import asyncio
import logging
import sys
from datetime import date

from sellbird_teemdrop import moteur
from sellbird_teemdrop.besoins import BESOINS, PAR_CODE
from sellbird_teemdrop.catalogue import Catalogue, CatalogueIndisponible
from sellbird_teemdrop.produits import Produits, ProduitValide, ValidationRefusee
from sellbird_teemdrop.site import AGENT, SiteIllisible, lire_indices

logger = logging.getLogger("sellbird.teemdrop")


def _dossier():
    from sellbird.workspace_home import current_home
    return current_home().data_dir / "teemdrop"


def _client():
    from sellbird.public_http import public_http_client
    return public_http_client(timeout=12.0, headers={
        "User-Agent": f"Mozilla/5.0 (compatible; {AGENT}/0.1)",
        "Accept": "text/html,application/xhtml+xml,*/*;q=0.8"})


async def cycle(ctx) -> None:
    await moteur.declarer_signaux(ctx.state)
    async with _client() as client:
        indices = await moteur.analyser_sites(ctx.state, client)
    offres = await moteur.publier_offres(ctx.state, Produits(_dossier()))
    if indices or offres:
        logger.info(f"TeemDrop : {indices} indice(s) trouvé(s), {offres} offre(s) prête(s).")


async def _analyser(args) -> int:
    async with _client() as client:
        indices = await lire_indices(client, args.site)
    if not indices:
        print("Aucun indice sur ce site : pas de mail à envoyer.")
        return 0
    catalogue = Catalogue(_dossier())
    for i in indices:
        print(f"\n{i.besoin.nom}  [{i.besoin.code}]")
        print(f"  vu : « {i.extrait} »\n  sur {i.url}")
        await _afficher(catalogue, i.besoin)
    return 0


async def _afficher(catalogue: Catalogue, besoin) -> None:
    trouves = await catalogue.pour(besoin)
    if not trouves:
        print("  TeemDrop : aucun produit qui corresponde.")
    for p in trouves[:3]:
        prix = f"{p.prix_min:.2f}" + (f" à {p.prix_max:.2f}" if p.prix_max > p.prix_min else "")
        print(f"  TeemDrop : {prix} $ hors livraison, {p.titre}")
    if besoin.electrique and trouves:
        print("  Électrique : certificat CE à demander avant de vendre.")


async def _chercher(args) -> int:
    catalogue = Catalogue(_dossier())
    for besoin in ([PAR_CODE[args.besoin]] if args.besoin else BESOINS):
        print(f"\n{besoin.nom}  [{besoin.code}]")
        await _afficher(catalogue, besoin)
    return 0


async def _valider(args) -> int:
    produit = ProduitValide(
        besoin=args.besoin, nom=args.nom, achat=args.achat, livraison=args.livraison,
        taxes=args.taxes, prix=args.prix, monnaie=args.monnaie, delai_jours=args.delai,
        stock_verifie_le=date.today().isoformat(), echantillon=not args.sans_echantillon,
        certificat_ce=args.certificat_ce)
    Produits(_dossier()).ajouter(produit, sans_echantillon=args.sans_echantillon)
    print(f"Validé : {produit.offre()}. Marge {produit.marge:.0%}, stock à revérifier dans 30 jours.")
    return 0


async def _etat(args) -> int:
    from sellbird.state import StateManager
    state = StateManager()
    await state.init_db()
    produits = Produits(_dossier())
    valides, proposables = produits.tous(), produits.proposables()
    for code, nombre in await moteur.demande(state):
        statut = ("prêt" if code in proposables else
                  "stock à revérifier" if code in valides else "à valider")
        print(f"{nombre:>5}  {statut:<20} {PAR_CODE[code].nom}  [{code}]")
    return 0


def commande(parser):
    actions = parser.add_subparsers(dest="action", required=True)
    a = actions.add_parser("analyser", help="Lire un site et trouver les produits qui vont avec")
    a.add_argument("site")
    a.set_defaults(suite=_analyser)
    a = actions.add_parser("chercher", help="Ce que TeemDrop propose pour chaque besoin")
    a.add_argument("besoin", nargs="?", choices=list(PAR_CODE))
    a.set_defaults(suite=_chercher)
    a = actions.add_parser("etat", help="La demande vue et les produits prêts")
    a.set_defaults(suite=_etat)
    a = actions.add_parser("valider", help="Autoriser un produit dans les mails (montants par pièce)")
    a.add_argument("besoin", choices=list(PAR_CODE))
    a.add_argument("--nom", required=True, help="nom en français, tel que le client le lira")
    a.add_argument("--achat", type=float, required=True)
    a.add_argument("--livraison", type=float, required=True)
    a.add_argument("--taxes", type=float, required=True,
                   help="douane et TVA d'import ; 0 seulement si TeemDrop l'a confirmé par écrit")
    a.add_argument("--prix", type=float, required=True, help="prix de vente, livraison comprise")
    a.add_argument("--monnaie", default="€", help="la même pour les quatre montants")
    a.add_argument("--delai", type=int, required=True, help="jours jusqu'à la livraison")
    a.add_argument("--certificat-ce", action="store_true")
    a.add_argument("--sans-echantillon", action="store_true")
    a.set_defaults(suite=_valider)

    def lancer(args):
        try:
            code = asyncio.run(args.suite(args))
        except (SiteIllisible, CatalogueIndisponible, ValidationRefusee) as e:
            print(f"Impossible : {e}", file=sys.stderr)
            code = 1
        if code:
            raise SystemExit(code)
    return lancer


def _ajouter_hotels() -> None:
    """La carte gratuite (OpenStreetMap) connaît les hôtels, Sellbird ne les demande pas."""
    from sellbird.collectors.discover import OpenStreetMap
    for mot in ("hotel", "hôtel"):
        OpenStreetMap.TAG_MAP.setdefault(mot, ["tourism=hotel"])


def install(registry) -> None:
    _ajouter_hotels()
    registry.add_tick_step("teemdrop.lien", cycle)
    registry.add_cli_command("teemdrop", commande, help="Relier un besoin au catalogue TeemDrop")

    async def regle(check):
        return await moteur.regle_envoi(Produits(_dossier()))(check)
    registry.add_send_rule("teemdrop.produit", regle)
