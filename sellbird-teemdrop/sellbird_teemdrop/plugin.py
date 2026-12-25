"""Le branchement dans Sellbird : commande, étape de cycle et règle d'envoi."""

from __future__ import annotations

import asyncio
import logging
import sys
from datetime import date
from pathlib import Path

from sellbird_teemdrop import adresses, entreprises, moteur
from sellbird_teemdrop.besoins import BESOINS, PAR_CODE, PAR_TYPE, TYPE_DE, TYPES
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
    produits = Produits(_dossier())
    try:
        prets = {TYPE_DE[c] for c in produits.proposables() if c in TYPE_DE}
        servies = await moteur.offres_par_type(ctx.state)
        types = prets or {nom for nom, _ in TYPES}
        ajoutees, region = await entreprises.recharger(
            ctx.state, _dossier(), produits_prets=bool(prets),
            a_lire=len(await moteur.a_lire(ctx.state, entreprises.RESTE_MINIMUM)),
            places=sum(PAR_TYPE - servies[nom] for nom in types))
        if ajoutees:
            logger.info(f"TeemDrop : {ajoutees} entreprise(s) ajoutée(s), région {region}.")
    except entreprises.ListeIndisponible as e:
        logger.warning(f"TeemDrop : {e}. Nouvel essai au prochain cycle.")
    async with _client() as client:
        indices = await moteur.analyser_sites(ctx.state, client)
    offres = await moteur.publier_offres(ctx.state, produits)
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
    vus, servies = await moteur.demande(state), await moteur.offres_par_type(state)

    def ligne(code):
        statut = ("prêt" if code in proposables else
                  "stock à revérifier" if code in valides else "à valider")
        print(f"  {vus[code]:>5} vu(s)  {statut:<20} {PAR_CODE[code].nom}  [{code}]")
    for nom, codes in TYPES:
        print(f"{nom} : {servies[nom]}/{PAR_TYPE} entreprises")
        for code in codes:
            ligne(code)
    print("Plus tard")
    for besoin in BESOINS:
        if besoin.code not in TYPE_DE:
            ligne(besoin.code)
    if not _verification_prete():
        print("\nBloquant : aucune clé de vérification d'adresses. Sans elle, aucun mail ne part."
              "\nMettre REOON_API_KEY dans .env (voir le README).")
    return 0


def _verification_prete() -> bool:
    from sellbird.config import load_env
    env = load_env()
    return bool(env.reoon_api_key or env.zerobounce_api_key or env.hunter_api_key)


async def _entreprises(args) -> int:
    from sellbird.state import StateManager
    state = StateManager()
    await state.init_db()
    nombre, region = await entreprises.ajouter_lot(state, _dossier(), args.nombre)
    print(f"{nombre} entreprise(s) ajoutée(s), région {region}." if nombre else "Plus aucune entreprise nouvelle en France.")
    return 0


async def _adresses(args) -> int:
    from sellbird.config import load_config, load_env
    from sellbird.mailboxes import ConnectRefused, MailboxStore
    from sellbird.secrets import SecretStore, SecretStoreUnavailable
    from sellbird.state import StateManager
    from sellbird.workspace_home import current_home

    config = load_config()
    fichier_config = Path(config._source_path)
    if fichier_config.name != "sellbird.local.yaml":
        raise adresses.FichierRefuse("il faut d'abord lancer installer.sh (sellbird.local.yaml absent)")
    state = StateManager()
    await state.init_db()
    magasin = MailboxStore(db_path=state.db_path)
    if args.fichier is None:
        nombre = 1 + len(await magasin.list_mailboxes())
        texte = fichier_config.read_text(encoding="utf-8")
        fichier_config.write_text(adresses.regler_rythme(texte, nombre, args.par_adresse), encoding="utf-8")
        print(f"{nombre} adresse(s) × {args.par_adresse} = {nombre * args.par_adresse} mails de prospection par jour au plus.")
        return 0
    try:
        bilan = await adresses.brancher(
            adresses.lire(args.fichier), magasin=magasin, secrets=SecretStore(), config=config,
            env=load_env(), fichier_config=fichier_config, fichier_env=current_home().env_file,
            par_adresse=args.par_adresse)
    except SecretStoreUnavailable:
        raise adresses.FichierRefuse(
            "aucun trousseau de mots de passe disponible (ou il est verrouillé). "
            "Il faut un Mac, un PC Windows ou un Linux avec bureau.") from None
    except ConnectRefused as e:
        raise adresses.FichierRefuse(str(e)) from None
    for email, raison in bilan.refusees:
        print(f"  laissée de côté : {email} ({raison})")
    if not bilan.branchees:
        print("Aucune adresse ne répond : rien n'a été changé.")
        return 1
    n = len(bilan.branchees)
    print(f"{n} adresse(s) branchée(s) × {args.par_adresse} = {n * args.par_adresse} mails de prospection "
          f"par jour au plus.\nAdresse principale : {bilan.principale}\nAucun mail n'a été envoyé."
          f"\nSupprime maintenant {args.fichier} : il contient les mots de passe.")
    return 1 if bilan.refusees else 0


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
    a = actions.add_parser("entreprises", help="Ajouter tout de suite des hôtels et restaurants de France")
    a.add_argument("--nombre", type=int, default=entreprises.LOT)
    a.set_defaults(suite=_entreprises)
    a = actions.add_parser("adresses", help="Brancher les adresses achetées, ou changer le rythme d'envoi")
    a.add_argument("fichier", nargs="?", type=Path, help="le CSV du vendeur ; sans fichier, change seulement le rythme")
    a.add_argument("--par-adresse", type=int, default=adresses.PAR_ADRESSE,
                   help="mails de prospection par adresse et par jour (défaut : 5)")
    a.set_defaults(suite=_adresses)

    def lancer(args):
        try:
            code = asyncio.run(args.suite(args))
        except (SiteIllisible, CatalogueIndisponible, ValidationRefusee,
                adresses.FichierRefuse, entreprises.ListeIndisponible) as e:
            print(f"Impossible : {e}", file=sys.stderr)
            code = 1
        if code:
            raise SystemExit(code)
    return lancer


# Sellbird ne connaît que les boîtes générales anglaises (info@, office@...).
_BOITES = ("direction", "contact", "info", "infos", "accueil", "reception", "hotel", "restaurant", "bonjour",
           "commercial", "evenements", "seminaires", "groupes", "reservation", "reservations", "resa")
_PAGES_CONTACT = ("/fr/contact", "/contactez-nous", "/nous-contacter")


def _parler_francais() -> None:
    """Les hôtels sur la carte gratuite, et les adresses générales à la française."""
    from sellbird.agents import scout
    from sellbird.collectors.discover import OpenStreetMap
    for mot in ("hotel", "hôtel"):
        OpenStreetMap.TAG_MAP.setdefault(mot, ["tourism=hotel"])
    scout.INBOX_PREFERRED = tuple(dict.fromkeys(_BOITES + tuple(scout.INBOX_PREFERRED)))
    scout.INBOX_PAGES = tuple(dict.fromkeys(tuple(scout.INBOX_PAGES) + _PAGES_CONTACT))


def install(registry) -> None:
    _parler_francais()
    registry.add_tick_step("teemdrop.lien", cycle)
    registry.add_cli_command("teemdrop", commande, help="Relier un besoin au catalogue TeemDrop")

    async def regle(check):
        return await moteur.regle_envoi(Produits(_dossier()))(check)
    registry.add_send_rule("teemdrop.produit", regle)
